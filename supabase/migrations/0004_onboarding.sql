-- Mission Hub: guided sign-up and team invites.

-- Extra details collected during set-up
alter table public.profiles add column if not exists emergency_contact text;
alter table public.profiles add column if not exists conduct_agreed_at timestamptz;

-- Team invites: an admin adds an email and role; when that person signs up, the role is applied automatically.
create table if not exists public.team_invites (
  email text primary key check (email = lower(email)),
  full_name text,
  role public.app_role not null check (role in ('instructor','staff','admin')),
  invited_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
alter table public.team_invites enable row level security;
create policy "invites admin" on public.team_invites for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.team_invites to authenticated;

-- Programs someone wants when no group is open yet
create table if not exists public.program_interests (
  participant_id uuid not null references public.participants(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (participant_id, program_id)
);
alter table public.program_interests enable row level security;
create policy "interest read" on public.program_interests for select using (
  public.is_staff() or exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
create policy "interest add" on public.program_interests for insert with check (
  exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
create policy "interest remove" on public.program_interests for delete using (
  public.is_staff() or exists (select 1 from public.participants p where p.id = participant_id and p.account_id = auth.uid())
);
grant select, insert, delete on public.program_interests to authenticated;

-- New account: create the profile, and apply a team invite if one matches the email.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.team_invites;
begin
  select * into inv from public.team_invites where email = lower(new.email) and accepted_at is null;
  insert into public.profiles (id, full_name, role)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), inv.full_name, ''),
          coalesce(inv.role, 'learner'));
  if inv.email is not null then
    update public.team_invites set accepted_at = now() where email = inv.email;
  end if;
  return new;
end $$;

-- Each group can narrow the program's age range (for example a 13 to 17 group within a 10 to 25 program).
alter table public.cohorts add column if not exists age_min int;
alter table public.cohorts add column if not exists age_max int;
update public.cohorts
   set age_min = (regexp_match(name, 'Ages (\d+) to (\d+)'))[1]::int,
       age_max = (regexp_match(name, 'Ages (\d+) to (\d+)'))[2]::int
 where age_min is null and name ~ 'Ages \d+ to \d+';

create or replace function public.guard_enrolment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_dob date; v_min int; v_max int; v_age int;
begin
  if auth.uid() is null then return new; end if;
  select p.date_of_birth into v_dob from public.participants p where p.id = new.participant_id;
  select coalesce(c.age_min, pr.age_min), coalesce(c.age_max, pr.age_max) into v_min, v_max
    from public.cohorts c join public.programs pr on pr.id = c.program_id where c.id = new.cohort_id;
  v_age := public.participant_age(v_dob);

  if v_age < 18 and not public.has_valid_consent(new.participant_id) then
    raise exception 'A parent or guardian must give consent before a participant under 18 can be enrolled';
  end if;

  if tg_op = 'INSERT' and (v_age < v_min or v_age > v_max) and not public.is_staff() then
    raise exception 'This group is for ages % to %', v_min, v_max;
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
