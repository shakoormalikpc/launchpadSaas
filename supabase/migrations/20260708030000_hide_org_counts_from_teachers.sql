-- Teachers should not see the organization's seat inventory.
--
-- get_teacher_dashboard previously returned per-bundle `purchased` and
-- `available` counts — the admin's org-wide pool numbers — which leaked into
-- the teacher's Invite Student dropdown ("Bundle — 18 seats left"). A teacher
-- only needs to know (a) their own quota and (b) whether a bundle can still be
-- invited into. Replace the counts with a `has_seats` boolean; the exact seat
-- math stays server-side in teacher_invite_student, which still hard-rejects
-- invites into a full bundle.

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
          'has_seats',   coalesce(pu.purchased, 0) - coalesce(li.assigned, 0) > 0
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
