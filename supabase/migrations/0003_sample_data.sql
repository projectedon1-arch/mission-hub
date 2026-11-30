-- Mission Hub: sample data support.
-- Every sample row is flagged is_sample = true so it can be shown as sample and removed in one step.

alter table public.profiles add column if not exists is_sample boolean not null default false;
alter table public.participants add column if not exists is_sample boolean not null default false;
alter table public.consents add column if not exists is_sample boolean not null default false;
alter table public.cohorts add column if not exists is_sample boolean not null default false;
alter table public.sessions add column if not exists is_sample boolean not null default false;
alter table public.enrolments add column if not exists is_sample boolean not null default false;
alter table public.attendance add column if not exists is_sample boolean not null default false;
alter table public.volunteer_applications add column if not exists is_sample boolean not null default false;
alter table public.activity_logs add column if not exists is_sample boolean not null default false;

-- Admins remove all sample data with one call: select public.purge_sample_data();
create or replace function public.purge_sample_data() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an administrator can remove sample data';
  end if;
  delete from public.cohorts where is_sample;            -- cascades to sessions, enrolments, attendance
  delete from public.consents where is_sample;
  delete from public.activity_logs where is_sample;
  delete from public.volunteer_applications where is_sample;
  delete from public.participants where is_sample;
  select count(*) into n from auth.users where raw_app_meta_data->>'sample' = 'true';
  delete from auth.users where raw_app_meta_data->>'sample' = 'true';  -- cascades to sample profiles
  return n;
end $$;

grant execute on function public.purge_sample_data() to authenticated;
