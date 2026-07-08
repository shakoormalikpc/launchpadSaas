-- ============================================================================
-- Teacher management layer (multi-tenant: Org Admin → Teachers → Students)
-- ----------------------------------------------------------------------------
-- Adds a second management tier between the organization owner (org_admin) and
-- students. The admin carves the org's purchased seat pool into per-teacher
-- quotas; each teacher can then invite/remove students only within their own
-- quota. Seat math stays consistent with the existing accounting:
--
--   organizations.total_seats  — purchased seats (unchanged, Stripe/webhook)
--   organizations.used_seats   — ALL assigned licenses (admin- or teacher-invited)
--   teachers.allocated_seats   — quota the admin reserved for that teacher
--   teachers.used_seats        — licenses that teacher has issued (trigger-kept)
--
-- Invariants enforced by the RPCs below (org row is locked FOR UPDATE first):
--   • sum(allocated_seats) + admin-direct-assigned ≤ total_seats
--   • a teacher's allocation can never drop below their used_seats
--   • a teacher can never issue more licenses than their allocation
--   • per-bundle availability (purchases − licenses) still gates every invite
--
-- Existing rows/flows are untouched: licenses.teacher_id is nullable, all
-- pre-existing licenses simply have no owning teacher (admin-direct).
-- Idempotent: safe to re-run.
-- ============================================================================

-- ── 1. teachers table ────────────────────────────────────────────────────────
create table if not exists public.teachers (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  user_id         uuid unique references public.profiles(id) on delete set null,
  teacher_email   text not null,
  allocated_seats int  not null default 0 check (allocated_seats >= 0),
  used_seats      int  not null default 0 check (used_seats >= 0),
  created_at      timestamptz not null default now(),
  unique (org_id, teacher_email)
);

create index if not exists idx_teachers_org on public.teachers(org_id);

alter table public.teachers enable row level security;

-- ── 2. licenses.teacher_id — which teacher issued this license ──────────────
alter table public.licenses
  add column if not exists teacher_id uuid references public.teachers(id) on delete set null;

create index if not exists idx_licenses_teacher on public.licenses(teacher_id);

-- ── 3. SECURITY DEFINER membership helpers (avoid RLS recursion, same pattern
--       as admin_org_ids / student_org_ids) ──────────────────────────────────
create or replace function public.teacher_record_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.teachers where user_id = auth.uid();
$$;

create or replace function public.teacher_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id from public.teachers where user_id = auth.uid();
$$;

grant execute on function public.teacher_record_ids() to authenticated, anon;
grant execute on function public.teacher_org_ids() to authenticated, anon;

-- ── 4. RLS policies ──────────────────────────────────────────────────────────
-- Admins manage the teacher roster of orgs they administer.
drop policy if exists "Admins manage their teachers" on public.teachers;
create policy "Admins manage their teachers"
  on public.teachers
  for all
  to authenticated
  using (org_id in (select public.admin_org_ids()))
  with check (org_id in (select public.admin_org_ids()));

-- A teacher can read their own teacher record (quota display).
drop policy if exists "Teachers read own record" on public.teachers;
create policy "Teachers read own record"
  on public.teachers
  for select
  to authenticated
  using (user_id = auth.uid());

-- A teacher can read the org they belong to (name/header display).
drop policy if exists "Teachers can read their org" on public.organizations;
create policy "Teachers can read their org"
  on public.organizations
  for select
  to authenticated
  using (id in (select public.teacher_org_ids()));

-- A teacher can read the licenses they issued (My Students table).
-- Writes go exclusively through the SECURITY DEFINER RPCs below.
drop policy if exists "Teachers read their issued licenses" on public.licenses;
create policy "Teachers read their issued licenses"
  on public.licenses
  for select
  to authenticated
  using (teacher_id in (select public.teacher_record_ids()));

-- ── 5. Trigger: keep teachers.used_seats in step with licenses ──────────────
-- Covers every path that creates/deletes/reassigns a teacher-issued license,
-- including the admin removing a teacher's student from the Participant
-- Directory (which bypasses the teacher RPCs).
create or replace function public.sync_teacher_used_seats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') and new.teacher_id is not null
     and (tg_op = 'INSERT' or new.teacher_id is distinct from old.teacher_id) then
    update public.teachers
    set used_seats = used_seats + 1
    where id = new.teacher_id;
  end if;

  if tg_op in ('DELETE', 'UPDATE') and old.teacher_id is not null
     and (tg_op = 'DELETE' or old.teacher_id is distinct from new.teacher_id) then
    update public.teachers
    set used_seats = greatest(used_seats - 1, 0)
    where id = old.teacher_id;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_teacher_used_seats on public.licenses;
create trigger trg_sync_teacher_used_seats
  after insert or update of teacher_id or delete on public.licenses
  for each row execute function public.sync_teacher_used_seats();

-- ── 6. admin_create_teacher — service-role only (called by the create-teacher
--       Edge Function AFTER it provisions the auth user + profile) ───────────
-- Locks the org row, validates the requested allocation against the free pool,
-- and inserts the teacher record. Raises on violation so the Edge Function can
-- roll the auth user back.
create or replace function public.admin_create_teacher(
  org_id_param        uuid,
  user_id_param       uuid,
  teacher_email_param text,
  allocated_param     int
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lock         uuid;
  v_total        int;
  v_org_used     int;
  v_alloc_sum    int;
  v_teacher_used int;
  v_admin_direct int;
  v_id           uuid;
begin
  if allocated_param is null or allocated_param < 0 then
    raise exception 'Allocated seats must be zero or more';
  end if;

  select id, total_seats, coalesce(used_seats, 0)
  into v_lock, v_total, v_org_used
  from public.organizations
  where id = org_id_param
  for update;

  if v_lock is null then
    raise exception 'Organization not found' using errcode = 'P0002';
  end if;

  select coalesce(sum(allocated_seats), 0), coalesce(sum(used_seats), 0)
  into v_alloc_sum, v_teacher_used
  from public.teachers
  where org_id = org_id_param;

  -- Seats consumed by students the admin assigned directly (not via a teacher).
  v_admin_direct := greatest(v_org_used - v_teacher_used, 0);

  if v_alloc_sum + allocated_param + v_admin_direct > v_total then
    raise exception 'Not enough unallocated seats: % requested, % available',
      allocated_param, greatest(v_total - v_alloc_sum - v_admin_direct, 0);
  end if;

  insert into public.teachers (org_id, user_id, teacher_email, allocated_seats)
  values (org_id_param, user_id_param, lower(teacher_email_param), allocated_param)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.admin_create_teacher(uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.admin_create_teacher(uuid, uuid, text, int) to service_role;

-- ── 7. adjust_teacher_seats — admin raises/lowers a teacher's quota ──────────
create or replace function public.adjust_teacher_seats(
  teacher_id_param uuid,
  new_allocation_param int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id       uuid;
  v_used         int;
  v_total        int;
  v_org_used     int;
  v_alloc_other  int;
  v_teacher_used int;
  v_admin_direct int;
begin
  if new_allocation_param is null or new_allocation_param < 0 then
    raise exception 'Allocated seats must be zero or more';
  end if;

  select t.org_id, t.used_seats into v_org_id, v_used
  from public.teachers t
  join public.organizations o on o.id = t.org_id
  where t.id = teacher_id_param and o.admin_id = auth.uid();

  if v_org_id is null then
    raise exception 'Teacher not found or not authorized' using errcode = '42501';
  end if;

  -- Serialize seat mutations for this org.
  select total_seats, coalesce(used_seats, 0) into v_total, v_org_used
  from public.organizations
  where id = v_org_id
  for update;

  -- Re-read used_seats under the lock (may have changed before we locked).
  select used_seats into v_used from public.teachers where id = teacher_id_param;

  if new_allocation_param < v_used then
    raise exception 'Allocation (%) cannot be below seats already used by this teacher (%)',
      new_allocation_param, v_used;
  end if;

  select coalesce(sum(allocated_seats), 0), coalesce(sum(used_seats), 0)
  into v_alloc_other, v_teacher_used
  from public.teachers
  where org_id = v_org_id and id <> teacher_id_param;

  v_admin_direct := greatest(v_org_used - v_teacher_used - v_used, 0);

  if v_alloc_other + new_allocation_param + v_admin_direct > v_total then
    raise exception 'Not enough unallocated seats: % requested, % available',
      new_allocation_param,
      greatest(v_total - v_alloc_other - v_admin_direct, 0);
  end if;

  update public.teachers
  set allocated_seats = new_allocation_param
  where id = teacher_id_param;
end;
$$;

grant execute on function public.adjust_teacher_seats(uuid, int) to authenticated;

-- ── 8. remove_teacher — admin removes a teacher, reclaiming their quota ─────
-- The teacher's students KEEP their licenses (they become admin-direct rows via
-- teacher_id → NULL), so no learner loses access; only the quota returns to the
-- pool. The teacher's profile role is cleared so they no longer route to the
-- teacher dashboard.
create or replace function public.remove_teacher(teacher_id_param uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id  uuid;
  v_user_id uuid;
begin
  select t.org_id, t.user_id into v_org_id, v_user_id
  from public.teachers t
  join public.organizations o on o.id = t.org_id
  where t.id = teacher_id_param and o.admin_id = auth.uid();

  if v_org_id is null then
    raise exception 'Teacher not found or not authorized' using errcode = '42501';
  end if;

  -- Detach their licenses first (trigger zeroes used_seats) so the FK's
  -- ON DELETE SET NULL never has to touch the row mid-delete.
  update public.licenses set teacher_id = null where teacher_id = teacher_id_param;

  delete from public.teachers where id = teacher_id_param;

  if v_user_id is not null then
    update public.profiles set role = null where id = v_user_id and role = 'teacher';
  end if;
end;
$$;

grant execute on function public.remove_teacher(uuid) to authenticated;

-- ── 9. get_org_teacher_summary — admin's Manage Teachers table ──────────────
create or replace function public.get_org_teacher_summary(org_id_param uuid)
returns table (
  teacher_id      uuid,
  first_name      text,
  last_name       text,
  teacher_email   text,
  allocated_seats int,
  used_seats      int,
  created_at      timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.organizations
    where id = org_id_param and admin_id = auth.uid()
  ) then
    raise exception 'Not authorized for this organization' using errcode = '42501';
  end if;

  return query
  select t.id,
         p.first_name,
         p.last_name,
         t.teacher_email,
         t.allocated_seats,
         -- Live count straight from licenses (source of truth for "used").
         (select count(*)::int from public.licenses l where l.teacher_id = t.id),
         t.created_at
  from public.teachers t
  left join public.profiles p on p.id = t.user_id
  where t.org_id = org_id_param
  order by t.created_at;
end;
$$;

grant execute on function public.get_org_teacher_summary(uuid) to authenticated;

-- ── 10. get_teacher_dashboard — teacher's own quota + org bundles ────────────
-- Returns NULL when the caller has no teacher record (revoked / not a teacher),
-- which the frontend renders as an "access unavailable" state.
create or replace function public.get_teacher_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_teacher public.teachers%rowtype;
  v_result  jsonb;
begin
  select * into v_teacher
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher.id is null then
    return null;
  end if;

  select jsonb_build_object(
    'teacher', jsonb_build_object(
      'id',              v_teacher.id,
      'org_id',          v_teacher.org_id,
      'teacher_email',   v_teacher.teacher_email,
      'allocated_seats', v_teacher.allocated_seats,
      'used_seats',      (select count(*) from public.licenses l where l.teacher_id = v_teacher.id)
    ),
    'org_name', (select name from public.organizations where id = v_teacher.org_id),
    'bundles', (
      select coalesce(jsonb_agg(x order by x->>'bundle_name'), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'bundle_id',   cb.id,
          'bundle_name', cb.name,
          'purchased',   coalesce(pu.purchased, 0),
          'available',   greatest(coalesce(pu.purchased, 0) - coalesce(li.assigned, 0), 0)
        ) as x
        from public.course_bundles cb
        join (
          select bundle_id, sum(seats_purchased)::int as purchased
          from public.purchases
          where org_id = v_teacher.org_id
          group by bundle_id
        ) pu on pu.bundle_id = cb.id
        left join (
          select bundle_id, count(*)::int as assigned
          from public.licenses
          where org_id = v_teacher.org_id
          group by bundle_id
        ) li on li.bundle_id = cb.id
        where coalesce(pu.purchased, 0) > 0
      ) t
    )
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_teacher_dashboard() to authenticated;

-- ── 11. get_teacher_students — teacher's My Students table w/ progress ──────
create or replace function public.get_teacher_students()
returns table (
  license_id        uuid,
  student_email     text,
  first_name        text,
  last_name         text,
  is_active         boolean,
  bundle_name       text,
  lessons_completed int,
  average_score     numeric,
  last_activity     timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_teacher_id uuid;
begin
  select id into v_teacher_id
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher_id is null then
    return;
  end if;

  return query
  select l.id,
         l.student_email,
         p.first_name,
         p.last_name,
         l.is_active,
         cb.name,
         coalesce(up.completed, 0)::int,
         up.avg_score,
         up.last_activity
  from public.licenses l
  left join public.profiles p on p.id = l.user_id
  left join public.course_bundles cb on cb.id = l.bundle_id
  left join lateral (
    select count(*) filter (where u.status = 'completed') as completed,
           round(avg(case when u.score_post_total > 0
                          then u.score_post::numeric / u.score_post_total * 100 end), 1) as avg_score,
           max(u.updated_at) as last_activity
    from public.user_progress u
    where u.user_id = l.user_id
  ) up on true
  where l.teacher_id = v_teacher_id
  order by l.student_email;
end;
$$;

grant execute on function public.get_teacher_students() to authenticated;

-- ── 12. teacher_invite_student — quota-gated license creation ────────────────
-- Locks the org row so concurrent invites (from this teacher, other teachers,
-- the admin, or magic links) serialize against the same seat math.
create or replace function public.teacher_invite_student(
  student_email_param text,
  bundle_id_param     uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher    public.teachers%rowtype;
  v_lock       uuid;
  v_used       int;
  v_purchased  int;
  v_assigned   int;
  v_bundle_name text;
  v_email      text := lower(trim(student_email_param));
  v_license_id uuid;
begin
  if v_email is null or v_email = '' then
    raise exception 'Student email is required';
  end if;

  select * into v_teacher
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher.id is null then
    raise exception 'No teacher record for this account' using errcode = '42501';
  end if;

  select id into v_lock
  from public.organizations
  where id = v_teacher.org_id
  for update;

  -- Re-read the allocation under the lock (the admin may have adjusted it),
  -- and take the quota check from the live license count.
  select allocated_seats into v_teacher.allocated_seats
  from public.teachers
  where id = v_teacher.id;

  select count(*) into v_used
  from public.licenses
  where teacher_id = v_teacher.id;

  if v_used >= v_teacher.allocated_seats then
    raise exception 'Seat quota reached: % of % seats used', v_used, v_teacher.allocated_seats;
  end if;

  -- Per-bundle availability, identical math to get_bundle_seat_summary.
  select coalesce(sum(seats_purchased), 0) into v_purchased
  from public.purchases
  where org_id = v_teacher.org_id and bundle_id = bundle_id_param;

  select count(*) into v_assigned
  from public.licenses
  where org_id = v_teacher.org_id and bundle_id = bundle_id_param;

  if v_purchased - v_assigned <= 0 then
    raise exception 'No seats available for this bundle';
  end if;

  -- One license per (email, bundle) within the org.
  if exists (
    select 1 from public.licenses
    where org_id = v_teacher.org_id
      and bundle_id = bundle_id_param
      and lower(student_email) = v_email
  ) then
    raise exception 'This student already has a license for that bundle';
  end if;

  select name into v_bundle_name from public.course_bundles where id = bundle_id_param;

  insert into public.licenses (org_id, bundle_id, student_email, teacher_id, is_active, course_type)
  values (v_teacher.org_id, bundle_id_param, v_email, v_teacher.id, false,
          coalesce(v_bundle_name, 'Fundamentals'))
  returning id into v_license_id;

  -- Keep the org headline counter in step (mirrors increment_used_seats).
  update public.organizations
  set used_seats = coalesce(used_seats, 0) + 1
  where id = v_teacher.org_id;

  return v_license_id;
end;
$$;

grant execute on function public.teacher_invite_student(text, uuid) to authenticated;

-- ── 13. teacher_remove_student — frees a seat inside the teacher's quota ─────
create or replace function public.teacher_remove_student(license_id_param uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher_id uuid;
  v_org_id     uuid;
begin
  select id into v_teacher_id
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher_id is null then
    raise exception 'No teacher record for this account' using errcode = '42501';
  end if;

  select org_id into v_org_id
  from public.licenses
  where id = license_id_param and teacher_id = v_teacher_id;

  if v_org_id is null then
    raise exception 'License not found or not issued by you' using errcode = '42501';
  end if;

  -- Serialize with other seat mutations for this org.
  perform 1 from public.organizations where id = v_org_id for update;

  delete from public.licenses where id = license_id_param;

  -- Return the seat to the org pool (mirrors decrement_used_seats).
  update public.organizations
  set used_seats = greatest(coalesce(used_seats, 0) - 1, 0)
  where id = v_org_id;
end;
$$;

grant execute on function public.teacher_remove_student(uuid) to authenticated;
