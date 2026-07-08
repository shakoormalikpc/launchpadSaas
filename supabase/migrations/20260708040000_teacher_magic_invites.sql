-- Teacher-scoped magic invite links.
--
-- Mirrors the admin's per-bundle magic links: each (teacher, bundle) pair gets
-- its own unique code (e.g. "SMSB-AFE-T4821"). A student opening
-- /signup?code=<CODE> self-registers through the existing join-via-code Edge
-- Function, but the seat is claimed against THAT TEACHER's quota — the license
-- row carries teacher_id, the sync trigger bumps teachers.used_seats, and the
-- claim is rejected with 'teacher_full' once the quota is exhausted.
--
-- Pieces:
--   1. org_bundle_invites.teacher_id  — NULL for admin links (unchanged rows),
--      set for teacher links. Uniqueness becomes per-(org,bundle,teacher).
--   2. get_or_create_teacher_invite_code(bundle) — teacher-facing mint.
--   3. claim_bundle_seat(..., teacher_id_param) — teacher-aware atomic claim.

-- ── 1. teacher_id on org_bundle_invites ─────────────────────────────────────
alter table public.org_bundle_invites
  add column if not exists teacher_id uuid references public.teachers(id) on delete cascade;

-- Replace the table-level unique (org_id, bundle_id) with two partial unique
-- indexes so admin links (teacher_id null) stay one-per-bundle while each
-- teacher also gets one-per-bundle.
alter table public.org_bundle_invites
  drop constraint if exists org_bundle_invites_org_id_bundle_id_key;

create unique index if not exists uq_org_bundle_invites_admin
  on public.org_bundle_invites (org_id, bundle_id)
  where teacher_id is null;

create unique index if not exists uq_org_bundle_invites_teacher
  on public.org_bundle_invites (org_id, bundle_id, teacher_id)
  where teacher_id is not null;

-- Teachers can read/manage their own invite links (admins already manage all
-- rows in their org via the existing policy).
drop policy if exists "Teachers manage their bundle invites" on public.org_bundle_invites;
create policy "Teachers manage their bundle invites"
  on public.org_bundle_invites
  for all
  to authenticated
  using (teacher_id in (select public.teacher_record_ids()))
  with check (teacher_id in (select public.teacher_record_ids()));

-- ── 2. Teacher-facing mint: one code per (teacher, bundle) ───────────────────
create or replace function public.get_or_create_teacher_invite_code(
  bundle_id_param uuid
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher     public.teachers%rowtype;
  v_existing    text;
  v_org_abbr    text;
  v_bundle_abbr text;
  v_code        text;
  v_try         int := 0;
begin
  select * into v_teacher
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher.id is null then
    raise exception 'No teacher record for this account' using errcode = '42501';
  end if;

  -- Already minted? Return it (idempotent).
  select invite_code into v_existing
  from public.org_bundle_invites
  where org_id = v_teacher.org_id
    and bundle_id = bundle_id_param
    and teacher_id = v_teacher.id;

  if v_existing is not null then
    return v_existing;
  end if;

  -- The bundle must actually belong to this org's purchases.
  if not exists (
    select 1 from public.purchases
    where org_id = v_teacher.org_id and bundle_id = bundle_id_param
  ) then
    raise exception 'Bundle not available for your organization' using errcode = 'P0002';
  end if;

  select public.abbrev_name(name, 5) into v_org_abbr
  from public.organizations where id = v_teacher.org_id;
  select public.abbrev_name(name, 4) into v_bundle_abbr
  from public.course_bundles where id = bundle_id_param;

  if v_bundle_abbr is null then
    raise exception 'Bundle not found' using errcode = 'P0002';
  end if;

  -- PREFIX-BUNDLE-T#### — the T marks it as a teacher link at a glance.
  loop
    v_try := v_try + 1;
    v_code := v_org_abbr || '-' || v_bundle_abbr || '-T' ||
              lpad(((floor(random() * 9000) + 1000)::int)::text, 4, '0');

    begin
      insert into public.org_bundle_invites (org_id, bundle_id, teacher_id, invite_code)
      values (v_teacher.org_id, bundle_id_param, v_teacher.id, v_code)
      returning invite_code into v_code;
      return v_code;
    exception
      when unique_violation then
        -- Concurrent mint for this (teacher, bundle) or a code collision.
        select invite_code into v_existing
        from public.org_bundle_invites
        where org_id = v_teacher.org_id
          and bundle_id = bundle_id_param
          and teacher_id = v_teacher.id;
        if v_existing is not null then
          return v_existing;
        end if;
        if v_try >= 10 then
          raise exception 'Could not generate a unique invite code';
        end if;
        -- else loop and retry with a new random suffix
    end;
  end loop;
end;
$$;

grant execute on function public.get_or_create_teacher_invite_code(uuid) to authenticated;

-- ── 3. Teacher-aware claim_bundle_seat ───────────────────────────────────────
-- Same contract as before plus an optional teacher_id_param. New return value
-- 'teacher_full' when the owning teacher's quota is exhausted (org bundle seats
-- may still exist — they belong to the admin/other teachers).
-- Signature changes require drop+create (CREATE OR REPLACE would just add an
-- overload and leave the old function behind).
drop function if exists public.claim_bundle_seat(uuid, uuid, uuid, text);

create function public.claim_bundle_seat(
  org_id_param        uuid,
  bundle_id_param     uuid,
  user_id_param       uuid,
  student_email_param text,
  teacher_id_param    uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lock          uuid;
  v_purchased     int;
  v_assigned      int;
  v_bundle_name   text;
  v_existing      uuid;
  v_allocated     int;
  v_teacher_used  int;
begin
  -- Serialize concurrent claims for this organization.
  select id into v_lock
  from public.organizations
  where id = org_id_param
  for update;

  if v_lock is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;

  -- Idempotency: already has an active license for THIS bundle? Grant, no seat.
  select id into v_existing
  from public.licenses
  where org_id = org_id_param
    and bundle_id = bundle_id_param
    and lower(student_email) = lower(student_email_param)
    and is_active = true
  limit 1;

  if v_existing is not null then
    update public.licenses
    set user_id = user_id_param
    where id = v_existing and user_id is distinct from user_id_param;
    return 'already_member';
  end if;

  -- Dedupe: an INACTIVE license already exists for this email+bundle (manual
  -- pre-invite already consumed a seat). Activate it in place — ownership and
  -- seat counters stay as they were.
  select id into v_existing
  from public.licenses
  where org_id = org_id_param
    and bundle_id = bundle_id_param
    and lower(student_email) = lower(student_email_param)
    and is_active = false
  limit 1;

  if v_existing is not null then
    update public.licenses
    set is_active = true,
        user_id = user_id_param
    where id = v_existing;
    return 'reactivated';
  end if;

  -- Teacher link: the seat must also fit inside that teacher's quota.
  if teacher_id_param is not null then
    select allocated_seats into v_allocated
    from public.teachers
    where id = teacher_id_param and org_id = org_id_param;

    if v_allocated is null then
      raise exception 'Teacher not found for this organization' using errcode = 'P0002';
    end if;

    select count(*) into v_teacher_used
    from public.licenses
    where teacher_id = teacher_id_param;

    if v_teacher_used >= v_allocated then
      return 'teacher_full';
    end if;
  end if;

  -- Seat math for this specific (org, bundle), identical to get_bundle_seat_summary.
  select coalesce(sum(seats_purchased), 0) into v_purchased
  from public.purchases
  where org_id = org_id_param and bundle_id = bundle_id_param;

  select count(*) into v_assigned
  from public.licenses
  where org_id = org_id_param and bundle_id = bundle_id_param;

  if v_purchased - v_assigned <= 0 then
    return 'full';
  end if;

  select name into v_bundle_name from public.course_bundles where id = bundle_id_param;

  -- Consume the seat: active, user-linked license, owned by the teacher when
  -- the join came through a teacher link (sync trigger bumps used_seats).
  insert into public.licenses (org_id, bundle_id, student_email, user_id, teacher_id, is_active, course_type)
  values (org_id_param, bundle_id_param, student_email_param, user_id_param, teacher_id_param, true,
          coalesce(v_bundle_name, 'Fundamentals'));

  -- Keep the org headline counter (used_seats) in step with assignments.
  update public.organizations
  set used_seats = coalesce(used_seats, 0) + 1
  where id = org_id_param;

  return 'joined';
end;
$$;

-- Only the service role (Edge Function) should call this directly.
revoke all on function public.claim_bundle_seat(uuid, uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.claim_bundle_seat(uuid, uuid, uuid, text, uuid) to service_role;
