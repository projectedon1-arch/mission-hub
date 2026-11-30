-- Anointed Mission portal: initial schema
-- Run once in Supabase: SQL Editor > New query > paste > Run.

create extension if not exists pgcrypto;

-- ---------- Types ----------
create type public.app_role as enum ('learner','parent','volunteer','instructor','staff','admin');
create type public.enrolment_status as enum ('requested','approved','waitlisted','withdrawn','declined');
create type public.volunteer_stage as enum ('submitted','references','vulnerable_sector_check','training','introductory_period','active','declined','withdrawn');

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.app_role not null default 'learner',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Helper functions (security definer, fixed search_path) ----------
create or replace function public.current_role_name() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('staff','admin') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_instructor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('instructor','staff','admin') from public.profiles where id = auth.uid()), false)
$$;

-- New auth user -> profile row
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Block role escalation: people may only pick learner, parent or volunteer for themselves.
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- SQL editor and service role (no signed-in user) are trusted
  if auth.uid() is null then return new; end if;
  new.updated_at := now();
  if new.role is distinct from old.role and not public.is_admin() then
    if auth.uid() is distinct from old.id
       or old.role not in ('learner','parent','volunteer')
       or new.role not in ('learner','parent','volunteer') then
      raise exception 'Only an administrator can assign this role';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard_role before update on public.profiles
for each row execute function public.guard_profile_role();

-- ---------- Participants (the young people and adults who take part) ----------
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.profiles(id) on delete cascade, -- the account that manages this participant
  full_name text not null,
  date_of_birth date not null,
  is_self boolean not null default false,
  support_needs text,
  created_at timestamptz not null default now(),
  constraint dob_reasonable check (date_of_birth > date '1900-01-01' and date_of_birth <= current_date)
);
create index on public.participants(account_id);

create or replace function public.participant_age(p_dob date) returns int
language sql immutable as $$ select date_part('year', age(current_date, p_dob))::int $$;

-- A participant under 18 cannot manage themselves: they must be added by a parent or guardian account.
create or replace function public.guard_participant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- SQL editor and service role (no signed-in user) are trusted
  if auth.uid() is null then return new; end if;
  if new.is_self and public.participant_age(new.date_of_birth) < 18 and not public.is_staff() then
    raise exception 'Participants under 18 must be registered by a parent or guardian';
  end if;
  return new;
end $$;

create trigger participants_guard before insert or update on public.participants
for each row execute function public.guard_participant();

-- ---------- Guardian consent ----------
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  guardian_id uuid not null references public.profiles(id),
  guardian_name text not null,
  relationship text not null,
  consent_version text not null default '2026-11',
  photo_consent boolean not null default false,
  emergency_contact text not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.consents(participant_id);

create or replace function public.has_valid_consent(p_participant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.consents c where c.participant_id = p_participant and c.revoked_at is null)
$$;

-- ---------- Programs, cohorts ----------
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null default '',
  age_min int not null default 10,
  age_max int not null default 25,
  active boolean not null default true,
  sort int not null default 0
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  schedule_note text,
  location text,
  open_for_requests boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.cohorts(program_id);

-- ---------- Enrolments ----------
create table public.enrolments (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  cohort_id uuid not null references public.cohorts(id) on delete cascade,
  status public.enrolment_status not null default 'requested',
  requested_by uuid not null references public.profiles(id),
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  unique (participant_id, cohort_id)
);
create index on public.enrolments(cohort_id);

-- Consent and age rules are enforced in the database, not only in the app.
create or replace function public.guard_enrolment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_dob date; v_min int; v_max int; v_age int;
begin
  if auth.uid() is null then return new; end if;
  select p.date_of_birth into v_dob from public.participants p where p.id = new.participant_id;
  select pr.age_min, pr.age_max into v_min, v_max
    from public.cohorts c join public.programs pr on pr.id = c.program_id where c.id = new.cohort_id;
  v_age := public.participant_age(v_dob);

  if v_age < 18 and not public.has_valid_consent(new.participant_id) then
    raise exception 'A parent or guardian must give consent before a participant under 18 can be enrolled';
  end if;

  if tg_op = 'INSERT' and (v_age < v_min or v_age > v_max) and not public.is_staff() then
    raise exception 'This program is for ages % to %', v_min, v_max;
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if not public.is_staff() and not (new.status = 'withdrawn') then
      raise exception 'Only staff can change this enrolment status';
    end if;
    if public.is_staff() then
      new.decided_by := auth.uid();
      new.decided_at := now();
    end if;
  end if;
  return new;
end $$;

create trigger enrolments_guard before insert or update on public.enrolments
for each row execute function public.guard_enrolment();

-- ---------- Sessions and attendance ----------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts(id) on delete cascade,
  starts_at timestamptz not null,
  topic text not null default '',
  lead_id uuid references public.profiles(id),
  second_adult_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.sessions(cohort_id, starts_at);

create table public.attendance (
  session_id uuid not null references public.sessions(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  present boolean not null,
  marked_by uuid not null default auth.uid() references public.profiles(id),
  marked_at timestamptz not null default now(),
  primary key (session_id, participant_id)
);

-- ---------- Volunteer applications and screening ----------
create table public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  roles text[] not null default '{}',
  availability text not null default '',
  motivation text not null default '',
  reference_1 text not null,
  reference_2 text not null,
  stage public.volunteer_stage not null default 'submitted',
  references_checked boolean not null default false,
  vsc_cleared boolean not null default false,
  vsc_date date,
  training_completed boolean not null default false,
  introductory_ends_on date,
  staff_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.guard_volunteer_app() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- SQL editor and service role (no signed-in user) are trusted
  if auth.uid() is null then return new; end if;
  new.updated_at := now();
  if not public.is_staff() then
    if new.stage is distinct from old.stage and new.stage <> 'withdrawn' then raise exception 'Only staff can move an application forward'; end if;
    if new.references_checked is distinct from old.references_checked
       or new.vsc_cleared is distinct from old.vsc_cleared
       or new.vsc_date is distinct from old.vsc_date
       or new.training_completed is distinct from old.training_completed
       or new.introductory_ends_on is distinct from old.introductory_ends_on
       or new.staff_notes is distinct from old.staff_notes then
      raise exception 'Only staff can update screening fields';
    end if;
  end if;
  if new.stage = 'active' and not (new.references_checked and new.vsc_cleared and new.training_completed) then
    raise exception 'References, Vulnerable Sector Check and training must be complete before a volunteer is active';
  end if;
  return new;
end $$;

create trigger volunteer_app_guard before update on public.volunteer_applications
for each row execute function public.guard_volunteer_app();

-- ---------- Instructor weekly activity log ----------
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  week_of date not null,
  hours numeric(5,2) not null check (hours >= 0 and hours <= 80),
  sessions_led int not null default 0 check (sessions_led >= 0),
  participants_reached int not null default 0 check (participants_reached >= 0),
  topics text not null default '',
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, week_of)
);

-- ---------- Audit log ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid(),
  action text not null,
  table_name text not null,
  row_id text,
  detail jsonb,
  at timestamptz not null default now()
);

create or replace function public.write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_row jsonb;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  insert into public.audit_log(action, table_name, row_id, detail)
  values (lower(tg_op), tg_table_name, v_row->>'id',
          case when tg_op = 'UPDATE' then jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new)) else v_row end);
  return null;
end $$;

create trigger audit_profiles after update of role on public.profiles for each row execute function public.write_audit();
create trigger audit_participants after insert or update or delete on public.participants for each row execute function public.write_audit();
create trigger audit_consents after insert or update or delete on public.consents for each row execute function public.write_audit();
create trigger audit_enrolments after insert or update or delete on public.enrolments for each row execute function public.write_audit();
create trigger audit_attendance after insert or update or delete on public.attendance for each row execute function public.write_audit();
create trigger audit_volunteers after insert or update or delete on public.volunteer_applications for each row execute function public.write_audit();
create trigger audit_activity after insert or update or delete on public.activity_logs for each row execute function public.write_audit();

-- ---------- Row level security ----------
alter table public.profiles enable row level security;
alter table public.participants enable row level security;
alter table public.consents enable row level security;
alter table public.programs enable row level security;
alter table public.cohorts enable row level security;
alter table public.enrolments enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.audit_log enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_instructor());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- participants
create policy "participants read" on public.participants for select using (account_id = auth.uid() or public.is_instructor());
create policy "participants insert" on public.participants for insert with check (account_id = auth.uid() or public.is_staff());
create policy "participants update" on public.participants for update using (account_id = auth.uid() or public.is_staff());

-- consents: only the guardian account that manages the participant may give consent
create policy "consents read" on public.consents for select using (guardian_id = auth.uid() or public.is_staff());
create policy "consents insert" on public.consents for insert with check (
  guardian_id = auth.uid()
  and exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid() and not p.is_self)
);
create policy "consents revoke" on public.consents for update using (guardian_id = auth.uid() or public.is_staff());

-- programs and cohorts: readable by any signed-in user, managed by staff
create policy "programs read" on public.programs for select using (auth.uid() is not null);
create policy "programs manage" on public.programs for all using (public.is_staff()) with check (public.is_staff());
create policy "cohorts read" on public.cohorts for select using (auth.uid() is not null);
create policy "cohorts manage" on public.cohorts for all using (public.is_staff()) with check (public.is_staff());

-- enrolments
create policy "enrolments read" on public.enrolments for select using (
  public.is_instructor() or exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
create policy "enrolments request" on public.enrolments for insert with check (
  requested_by = auth.uid() and status = 'requested'
  and exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
create policy "enrolments update" on public.enrolments for update using (
  public.is_staff() or exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);

-- sessions and attendance
create policy "sessions read" on public.sessions for select using (
  public.is_instructor() or exists (
    select 1 from public.enrolments e join public.participants p on p.id = e.participant_id
    where e.cohort_id = sessions.cohort_id and e.status = 'approved' and p.account_id = auth.uid())
);
create policy "sessions manage" on public.sessions for all using (public.is_instructor()) with check (public.is_instructor());
create policy "attendance read" on public.attendance for select using (
  public.is_instructor() or exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
create policy "attendance mark" on public.attendance for insert with check (public.is_instructor());
create policy "attendance change" on public.attendance for update using (public.is_instructor());

-- volunteer applications
create policy "volunteer read" on public.volunteer_applications for select using (user_id = auth.uid() or public.is_staff());
create policy "volunteer apply" on public.volunteer_applications for insert with check (user_id = auth.uid() and stage = 'submitted');
create policy "volunteer update" on public.volunteer_applications for update using (user_id = auth.uid() or public.is_staff());

-- activity logs
create policy "activity read" on public.activity_logs for select using (user_id = auth.uid() or public.is_staff());
create policy "activity write" on public.activity_logs for insert with check (user_id = auth.uid() and public.is_instructor());
create policy "activity update" on public.activity_logs for update using (user_id = auth.uid());

-- audit log: staff read only; rows are written by triggers
create policy "audit read" on public.audit_log for select using (public.is_staff());

-- ---------- Starter data: the programs listed on anointedmission.ca ----------
insert into public.programs (slug, title, summary, age_min, age_max, sort) values
 ('bible-study','Bible Study','Small groups by age where you open God''s Word together, ask real questions and pray for one another.',10,25,1),
 ('ai-machine-learning','AI & Machine Learning','A four-stage pathway from first programming lessons to applied projects and a portfolio.',10,25,2),
 ('cybersecurity','Cybersecurity','A four-stage pathway in networks, Linux and security, practised only in isolated labs.',10,25,3),
 ('digital-design','Digital Design & Content','Design, video and content skills for the digital world.',10,25,4),
 ('career-launch','Career Launch','Four-week cohorts: résumé and interview preparation, job shadowing and support for a first job or a place in college or university.',16,25,5),
 ('money-skills','Money Skills','Practical financial literacy: budgeting, saving, banking, credit and planning ahead.',10,25,6),
 ('mentorship','Mentorship','One-to-one mentoring by a screened adult volunteer for at least six months.',10,25,7),
 ('pre-teen-explorers','Pre-teen Explorers','Saturday sessions that introduce technology, faith and life skills.',10,12,8);

-- Accounts created before this script ran get their profile now.
insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict (id) do nothing;

-- Newer Supabase projects do not expose new tables automatically.
-- Signed-in users can reach the tables; row level security decides which rows.
grant select, insert, update on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update on tables to authenticated;
