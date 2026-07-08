-- Allow the new 'teacher' role on profiles.
--
-- The remote DB has a check_role_types constraint (predates the repo's
-- migration history) that only permits the original role values, so the
-- create-teacher Edge Function failed with:
--   new row for relation "profiles" violates check constraint "check_role_types"
--
-- Old definition (from the push output when this was applied):
--   CHECK (role = ANY (ARRAY['student', 'org_admin', 'super_admin']))
-- 'super_admin' was scaffold dead weight — zero rows carried it and no code
-- references it — so the rebuilt set is: student, org_admin, teacher, NULL
-- (see SignUp, DemoSignUp, create-teacher for every writer).

-- Log the old definition into the push output for the record.
do $$
begin
  raise notice 'old check_role_types: %', coalesce((
    select pg_get_constraintdef(oid)
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'check_role_types'
  ), '(constraint did not exist)');
end $$;

alter table public.profiles drop constraint if exists check_role_types;

alter table public.profiles add constraint check_role_types
  check (role is null or role in ('student', 'org_admin', 'teacher')) not valid;

-- Validate existing rows; if any legacy row carries an unexpected role value,
-- keep the constraint NOT VALID (new writes are still enforced) rather than
-- failing the migration.
do $$
begin
  alter table public.profiles validate constraint check_role_types;
exception
  when check_violation then
    raise notice 'check_role_types left NOT VALID: some existing rows have unexpected role values';
end $$;
