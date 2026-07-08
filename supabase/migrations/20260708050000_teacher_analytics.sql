-- Teacher-scoped analytics + roster user ids.
--
-- 1. get_teacher_analytics — identical payload shape to get_org_analytics
--    (totals / perLesson / leaderboard / students / trend) so the frontend
--    AnalyticsSection renders it unchanged, but the student population is
--    ONLY the licenses issued by the calling teacher. Self-authorizing: the
--    caller's teacher record is resolved from auth.uid().
--
-- 2. get_teacher_students gains user_id (needed for the analytics student
--    filter dropdown). Return-type changes require drop + create.

create or replace function public.get_teacher_analytics(
  date_from         timestamptz DEFAULT NULL,
  date_to           timestamptz DEFAULT NULL,
  lesson_id_param   text        DEFAULT NULL,
  student_id_param  uuid        DEFAULT NULL
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_teacher_id uuid;
  v_result     jsonb;
begin
  select id into v_teacher_id
  from public.teachers
  where user_id = auth.uid()
  limit 1;

  if v_teacher_id is null then
    raise exception 'No teacher record for this account' using errcode = '42501';
  end if;

  with org_students as (
    select distinct on (l.user_id)
           l.user_id,
           l.student_email as email,
           nullif(trim(concat_ws(' ', p.first_name, p.last_name)), '') as name
    from public.licenses l
    left join public.profiles p on p.id = l.user_id
    where l.teacher_id = v_teacher_id
      and l.user_id is not null
    order by l.user_id
  ),
  att as (
    select a.user_id,
           a.lesson_id,
           a.completed_at,
           case when a.score_pre_total  > 0
                then a.score_pre::numeric  / a.score_pre_total  * 100 end as pre_pct,
           case when a.score_post_total > 0
                then a.score_post::numeric / a.score_post_total * 100 end as post_pct
    from public.lesson_attempts a
    join org_students s on s.user_id = a.user_id
    where (date_from        is null or a.completed_at >= date_from)
      and (date_to          is null or a.completed_at <= date_to)
      and (lesson_id_param  is null or a.lesson_id = lesson_id_param)
      and (student_id_param is null or a.user_id  = student_id_param)
  )
  select jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'students',             (select count(*) from org_students),
        'activeStudents',       (select count(distinct user_id) from att),
        'attempts',             (select count(*) from att),
        'lessonsCompleted',     (select count(distinct (user_id, lesson_id)) from att),
        'avgPrePct',            (select round(avg(pre_pct), 1) from att),
        'avgPostPct',           (select round(avg(post_pct), 1) from att),
        'avgGrowthPct',         (select round(avg(post_pct - pre_pct), 1) from att),
        'avgAttemptsPerLesson', (select round(count(*)::numeric
                                   / nullif(count(distinct (user_id, lesson_id)), 0), 2) from att)
      )
    ),
    'perLesson', (
      select coalesce(jsonb_agg(x order by x->>'lessonId'), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'lessonId',    lesson_id,
          'attempts',    count(*),
          'students',    count(distinct user_id),
          'avgPrePct',   round(avg(pre_pct), 1),
          'avgPostPct',  round(avg(post_pct), 1),
          'growthPct',   round(avg(post_pct - pre_pct), 1),
          'avgAttempts', round(count(*)::numeric / nullif(count(distinct user_id), 0), 2)
        ) as x
        from att
        group by lesson_id
      ) t
    ),
    'leaderboard', (
      select coalesce(jsonb_agg(x order by (x->>'avgPostPct')::numeric desc nulls last), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'userId',           a.user_id,
          'name',             s.name,
          'email',            s.email,
          'lessonsCompleted', count(distinct a.lesson_id),
          'avgPostPct',       round(avg(a.post_pct), 1),
          'avgGrowthPct',     round(avg(a.post_pct - a.pre_pct), 1),
          'totalAttempts',    count(*)
        ) as x
        from att a
        join org_students s on s.user_id = a.user_id
        group by a.user_id, s.name, s.email
      ) t
    ),
    'students', (
      select coalesce(jsonb_agg(x order by lower(coalesce(x->>'name', x->>'email'))), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'userId',           a.user_id,
          'name',             s.name,
          'email',            s.email,
          'lessonsCompleted', count(distinct a.lesson_id),
          'avgPrePct',        round(avg(a.pre_pct), 1),
          'avgPostPct',       round(avg(a.post_pct), 1),
          'growthPct',        round(avg(a.post_pct - a.pre_pct), 1),
          'totalAttempts',    count(*),
          'lastActivity',     max(a.completed_at)
        ) as x
        from att a
        join org_students s on s.user_id = a.user_id
        group by a.user_id, s.name, s.email
      ) t
    ),
    'trend', (
      select coalesce(jsonb_agg(x order by x->>'date'), '[]'::jsonb)
      from (
        select jsonb_build_object(
          'date',        to_char(date_trunc('day', completed_at), 'YYYY-MM-DD'),
          'avgPostPct',  round(avg(post_pct), 1),
          'completions', count(*)
        ) as x
        from att
        group by date_trunc('day', completed_at)
      ) t
    )
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_teacher_analytics(timestamptz, timestamptz, text, uuid) to authenticated;

-- ── get_teacher_students: add user_id for the analytics roster ──────────────
drop function if exists public.get_teacher_students();

create function public.get_teacher_students()
returns table (
  license_id        uuid,
  user_id           uuid,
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
  where teachers.user_id = auth.uid()
  limit 1;

  if v_teacher_id is null then
    return;
  end if;

  return query
  select l.id,
         l.user_id,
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
