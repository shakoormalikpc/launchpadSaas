-- Consolidate ALL role check constraints on profiles into one.
--
-- After 20260708010000 rebuilt check_role_types, teacher creation still failed
-- on a SECOND pre-repo constraint, "profiles_role_check" — the remote table has
-- accumulated duplicate role checks over time, each with its own allowed set.
-- Rather than fixing them one by one, drop every check constraint on profiles
-- that references the role column (logging each definition into the push
-- output) and re-add the single canonical one.

do $$
declare
  r record;
begin
  for r in
    select conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    raise notice 'dropping profiles check constraint "%": %', r.conname, r.def;
    execute format('alter table public.profiles drop constraint %I', r.conname);
  end loop;
end $$;

-- The one canonical role constraint: every value the app writes, plus NULL
-- (pre-/complete-profile accounts). See SignUp, DemoSignUp, create-teacher.
alter table public.profiles add constraint check_role_types
  check (role is null or role in ('student', 'org_admin', 'teacher')) not valid;

-- Validate existing rows; if any legacy row carries an unexpected role value,
-- keep the constraint NOT VALID (new writes still enforced) rather than
-- failing the migration.
do $$
begin
  alter table public.profiles validate constraint check_role_types;
exception
  when check_violation then
    raise notice 'check_role_types left NOT VALID: some existing rows have unexpected role values';
end $$;
