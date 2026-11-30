import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { CalendarClock, MapPin, UserPlus } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Badge, Empty, EnrolmentBadge, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { ageFrom, isStaff, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

const enc = encodeURIComponent;

async function requestPlace(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile();
  const slug = String(fd.get("slug"));
  const participant_id = String(fd.get("participant_id") || "");
  const cohort_id = String(fd.get("cohort_id") || "");
  if (!participant_id || !cohort_id) redirect(`/programs/${slug}?error=${enc("Choose who is joining.")}`);
  const { error } = await supabase.from("enrolments").insert({ participant_id, cohort_id, requested_by: profile.id });
  if (error) redirect(`/programs/${slug}?error=${enc(error.code === "23505" ? "That person has already requested this group." : error.message)}`);
  revalidatePath("/", "layout");
  redirect(`/programs/${slug}?ok=${enc("Request sent. We'll confirm the place by email.")}`);
}

export default async function Program({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const { supabase, profile } = await requireProfile();
  const { ok, error } = await msg(searchParams);
  const [{ data: program }, { data: people }, { data: mine }] = await Promise.all([
    supabase.from("programs").select("id, slug, title, summary, age_min, age_max, cohorts(id, name, starts_on, ends_on, schedule_note, location, open_for_requests, age_min, age_max)").eq("slug", slug).maybeSingle(),
    supabase.from("participants").select("id, full_name, date_of_birth, consents(revoked_at), is_self").eq("account_id", profile.id).order("full_name"),
    supabase.from("enrolments").select("cohort_id, status, participants!inner(full_name, account_id)").eq("participants.account_id", profile.id),
  ]);
  if (!program) notFound();
  const p = program as any;
  const cohorts = ((p.cohorts ?? []) as any[]).sort((a, b) => (a.starts_on ?? "").localeCompare(b.starts_on ?? ""));
  const eligible = ((people ?? []) as any[]).filter((x) => {
    const a = ageFrom(x.date_of_birth);
    const consented = x.is_self || (x.consents ?? []).some((c: any) => !c.revoked_at);
    return a >= p.age_min && a <= p.age_max && consented;
  });
  const canRequest = profile.role === "parent" || profile.role === "learner";

  return (
    <Shell profile={profile}>
      <PageHeader
        crumbs={[{ href: "/programs", label: "Programs" }]}
        title={p.title}
        description={p.summary}
        actions={<span className="num rounded-md border border-line-2 bg-surface px-2.5 py-1.5 text-[12.5px] text-ink-2">Ages {p.age_min} to {p.age_max}</span>}
      />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Groups" bodyClass="" action={<span className="num text-[12px] text-muted">{cohorts.length}</span>}>
          {cohorts.length === 0 ? (
            <Empty icon={CalendarClock} title="New groups are being scheduled" action={isStaff(profile.role) ? <Link href="/cohorts" className="btn-primary">Create a group</Link> : undefined}>
              {isStaff(profile.role) ? "Create the first group for this program." : "Check back soon, or email info@anointedmission.ca to hear when one opens."}
            </Empty>
          ) : (
            <ul>
              {cohorts.map((c) => {
                const requested = ((mine ?? []) as any[]).filter((m) => m.cohort_id === c.id);
                return (
                  <li key={c.id} className="border-b border-line px-5 py-4 last:border-b-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[14px] font-medium text-ink">{c.name}</p>
                        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
                          {c.schedule_note && <span className="flex items-center gap-1.5"><CalendarClock size={13} /> {c.schedule_note}</span>}
                          {c.location && <span className="flex items-center gap-1.5"><MapPin size={13} /> {c.location}</span>}
                          {c.starts_on && <span className="num">{fmtDate(c.starts_on)}{c.ends_on ? ` to ${fmtDate(c.ends_on)}` : ""}</span>}
                        </p>
                      </div>
                      {c.open_for_requests ? <Badge tone="ok">Open</Badge> : <Badge>Closed</Badge>}
                    </div>
                    {requested.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">{requested.map((r: any, i: number) => <span key={i} className="flex items-center gap-2 text-[12.5px] text-ink-2">{r.participants.full_name} <EnrolmentBadge status={r.status} /></span>)}</div>
                    )}
                    {canRequest && c.open_for_requests && eligible.some((x) => { const a = ageFrom(x.date_of_birth); return a >= (c.age_min ?? 0) && a <= (c.age_max ?? 99); }) && (
                      <form action={requestPlace} className="mt-3 flex flex-wrap gap-2">
                        <input type="hidden" name="slug" value={p.slug} />
                        <input type="hidden" name="cohort_id" value={c.id} />
                        <select name="participant_id" className="input !h-8 !w-auto text-[13px]" aria-label="Who is joining">
                          {eligible.filter((x) => { const a = ageFrom(x.date_of_birth); return a >= (c.age_min ?? 0) && a <= (c.age_max ?? 99); }).map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}
                        </select>
                        <button className="btn-primary btn-sm">Request a place</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <div className="space-y-6">
          {canRequest && eligible.length === 0 && (
            <Panel title="Before you request">
              <p className="text-[13px] text-muted">
                {profile.role === "parent"
                  ? `Add a child aged ${p.age_min} to ${p.age_max} and give consent, then you can request a place here.`
                  : `This program is for ages ${p.age_min} to ${p.age_max}.`}
              </p>
              {profile.role === "parent" && <Link href="/family" className="btn-secondary mt-4"><UserPlus size={15} /> Add a child</Link>}
            </Panel>
          )}
          <Panel title="How places work">
            <ol className="space-y-3 text-[13px] text-ink-2">
              {["You request a place in an open group.", "Our team reviews each request.", "You get a confirmation, or a spot on the waitlist.", "Your child's sessions show on your home page."].map((t, i) => (
                <li key={i} className="grid grid-cols-[22px_1fr] gap-2"><span className="num text-[12px] text-faint">{i + 1}.</span>{t}</li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}
