-- Mission Hub: richer volunteer applications, and invites for every team role.

-- Volunteer application: the same depth as the website team application.
alter table public.volunteer_applications
  add column if not exists position text,                 -- set for invited team members (e.g. "Financial Literacy Instructor")
  add column if not exists contact_pref text,
  add column if not exists location text,
  add column if not exists availability_days text[] not null default '{}',
  add column if not exists serve_where text[] not null default '{}',
  add column if not exists hours_per_month text,
  add column if not exists skills text,
  add column if not exists youth_experience boolean,
  add column if not exists youth_detail text,
  add column if not exists scenario text,
  add column if not exists faith_fit text,
  add column if not exists church text,
  add column if not exists heard text,
  add column if not exists ref1 jsonb,
  add column if not exists ref2 jsonb,
  add column if not exists record_disclosed boolean,
  add column if not exists access_needs text,
  add column if not exists signature text,
  add column if not exists declared_at timestamptz;

-- Invites can now be for volunteer-level team roles too (Youth Mentor, Lab Assistant), with a position name.
alter table public.team_invites drop constraint if exists team_invites_role_check;
alter table public.team_invites add constraint team_invites_role_check check (role in ('volunteer','instructor','staff','admin'));
alter table public.team_invites add column if not exists position text;

-- New account: create the profile; if invited, apply the role and open their screening record.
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
    if inv.role in ('volunteer','instructor') then
      insert into public.volunteer_applications (user_id, roles, position, reference_1, reference_2, stage, availability, motivation)
      values (new.id, array[coalesce(inv.position, initcap(inv.role::text))], inv.position,
              'See the website team application', 'See the website team application', 'references',
              'See the website team application', 'Accepted through the team application')
      on conflict (user_id) do nothing;
    end if;
  end if;
  return new;
end $$;
