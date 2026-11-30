-- Mission Hub v2: link audit entries to people so the activity feed can show names.
alter table public.audit_log
  add constraint audit_log_actor_fkey foreign key (actor) references public.profiles(id) on delete set null;
