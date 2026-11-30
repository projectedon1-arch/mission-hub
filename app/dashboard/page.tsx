import Link from "next/link";
import { ArrowRight, CalendarX2, Check, Clock3, FileCheck2, Inbox, NotebookPen, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Avatar, Badge, Empty, EnrolmentBadge, Notice, Panel, Stat, fmtDate, fmtDay, fmtTime } from "@/components/ui";
import { ageFrom, isInstructor, isStaff, requireProfile, type Profile } from "@/lib/auth";
import { greeting, mondayOf } from "@/lib/greeting";
import { msg, type SP } from "@/lib/site";
import { STAGES } from "@/lib/volunteer";
import { decideEnrolment } from "../staff/actions";
import { describe } from "@/lib/audit";
import { StageTrack } from "@/components/StageTrack";

export const metadata = { title: "Home" };
type Supa = Awaited<ReturnType<typeof requireProfile>>["supabase"];

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { ok, error } = await msg(searchParams);
  const first = profile.full_name.split(" ")[0] || "there";

  return (
    <Shell profile={profile}>
      <Notice ok={ok} error={error} />
      <header className="mb-7 border-b border-line pb-5">
        <p className="kicker mb-1.5">Home</p>
        <h1 className="h1">{greeting()}, {first}</h1>
      </header>
      {isStaff(profile.role) ? (
        <StaffHome supabase={supabase} />
      ) : profile.role === "instructor" ? (
        <InstructorHome supabase={supabase} profile={profile} />
      ) : profile.role === "volunteer" ? (
        <VolunteerHome supabase={supabase} profile={profile} />
      ) : (
        <FamilyHome supabase={supabase} profile={profile} />
      )}
    </Shell>
  );
}

/* ---------- Shared: sessions in the next 7 days ---------- */
async function WeekSessions({ supabase, mineOnly, staffView = true }: { supabase: Supa; mineOnly?: string; staffView?: boolean }) {
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 864e5);
  let q = supabase
    .from("sessions")
    .select("id, starts_at, topic, lead_id, second_adult_id, cohorts(id, name, location, programs(title))")
    .gte("starts_at", now.toISOString())
    .lte("starts_at", end.toISOString())
    .order("starts_at")
    .limit(8);
  if (mineOnly) q = q.or(`lead_id.eq.${mineOnly},second_adult_id.eq.${mineOnly}`);
  const { data } = await q;
  const rows = (data ?? []) as any[];
  return (
    <Panel title="Next 7 days" bodyClass="" action={<span className="num text-[12px] text-muted">{rows.length} session{rows.length === 1 ? "" : "s"}</span>}>
      {rows.length === 0 ? (
        <Empty icon={CalendarX2} title="Nothing scheduled this week">Sessions appear here once a group has dates.</Empty>
      ) : (
        <ul>
          {rows.map((s) => {
            const twoAdults = !!(s.lead_id && s.second_adult_id);
            return (
              <li key={s.id} className="grid grid-cols-[84px_1fr_auto] items-center gap-4 border-b border-line px-5 py-3 last:border-b-0">
                <div className="leading-tight">
                  <p className="num text-[12px] uppercase text-muted">{fmtDay(s.starts_at).split(",")[0]}</p>
                  <p className="num text-[15px] font-medium text-ink">{fmtTime(s.starts_at)}</p>
                </div>
                <div className="min-w-0">
                  <Link href={`/cohorts/${s.cohorts?.id}`} className="block truncate text-[13.5px] font-medium text-ink hover:underline">{s.cohorts?.programs?.title} · {s.cohorts?.name}</Link>
                  <p className="truncate text-[12.5px] text-muted">{[s.topic, s.cohorts?.location].filter(Boolean).join(" · ") || "No topic yet"}</p>
                </div>
                {staffView ? (twoAdults ? <Badge tone="ok">2 adults</Badge> : <Badge tone="bad">Second adult needed</Badge>) : <span />}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ---------- Staff and admin ---------- */
async function StaffHome({ supabase }: { supabase: Supa }) {
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const [{ data: pending, count: pendingCount }, { data: apps }, { count: participants }, { data: logs }, { data: audit }] = await Promise.all([
    supabase
      .from("enrolments")
      .select("id, created_at, participants(full_name, date_of_birth), cohorts(name, programs(title))", { count: "exact" })
      .eq("status", "requested")
      .order("created_at")
      .limit(6),
    supabase.from("volunteer_applications").select("stage"),
    supabase.from("participants").select("id", { count: "exact", head: true }),
    supabase.from("activity_logs").select("hours, sessions_led").gte("week_of", since),
    supabase.from("audit_log").select("id, action, table_name, at, profiles:actor(full_name)").order("at", { ascending: false }).limit(6),
  ]);
  const hours = (logs ?? []).reduce((a, r: any) => a + Number(r.hours), 0);
  const sessions = (logs ?? []).reduce((a, r: any) => a + r.sessions_led, 0);
  const stageCounts = STAGES.map((s) => ({ ...s, n: (apps ?? []).filter((a: any) => a.stage === s.key).length }));
  const inScreening = stageCounts.filter((s) => s.key !== "active").reduce((a, s) => a + s.n, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Awaiting decision" value={pendingCount ?? 0} sub="Enrolment requests" href="/staff/enrolments" />
        <Stat label="In screening" value={inScreening} sub="Volunteer applications" href="/staff/volunteers" />
        <Stat label="Participants" value={participants ?? 0} sub="Registered young people and adults" />
        <Stat label="Teaching, 30 days" value={hours.toFixed(1)} sub={`Hours across ${sessions} sessions`} href="/staff" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          title="Needs a decision"
          bodyClass=""
          action={<Link href="/staff/enrolments" className="flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">All requests <ArrowRight size={13} /></Link>}
        >
          {(pending ?? []).length === 0 ? (
            <Empty icon={Inbox} title="You're all caught up">New enrolment requests from families will appear here.</Empty>
          ) : (
            <table className="tbl">
              <thead><tr><th>Participant</th><th>Program</th><th>Requested</th><th className="text-right">Decide</th></tr></thead>
              <tbody>
                {(pending as any[]).map((e) => (
                  <tr key={e.id}>
                    <td><span className="font-medium text-ink">{e.participants?.full_name}</span><span className="num ml-2 text-[12px] text-muted">{e.participants && ageFrom(e.participants.date_of_birth)}y</span></td>
                    <td>{e.cohorts?.programs?.title}<div className="text-[12px] text-muted">{e.cohorts?.name}</div></td>
                    <td className="num text-[12.5px]">{fmtDate(e.created_at)}</td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <form action={decideEnrolment}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="back" value="/dashboard" /><input type="hidden" name="status" value="waitlisted" /><button className="btn-secondary btn-sm">Waitlist</button></form>
                        <form action={decideEnrolment}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="back" value="/dashboard" /><input type="hidden" name="status" value="approved" /><button className="btn-primary btn-sm"><Check size={14} /> Approve</button></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Volunteer screening" action={<Link href="/staff/volunteers" className="flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">Open board <ArrowRight size={13} /></Link>}>
          <ol className="space-y-2.5">
            {stageCounts.map((s, i) => {
              const max = Math.max(1, ...stageCounts.map((x) => x.n));
              return (
                <li key={s.key} className="grid grid-cols-[18px_minmax(0,1fr)_minmax(0,1.2fr)_24px] items-center gap-3 text-[13px]">
                  <span className="num text-[11px] text-faint">{i + 1}</span>
                  <span className="truncate text-ink-2">{s.label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-sunken"><span className={`block h-full rounded-full ${s.key === "active" ? "bg-ok" : "bg-ink-2"}`} style={{ width: `${(s.n / max) * 100}%` }} /></span>
                  <span className="num text-right text-ink">{s.n}</span>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <WeekSessions supabase={supabase} />
        <Panel title="Recent activity" bodyClass="" action={<Link href="/staff/audit" className="flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">Audit log <ArrowRight size={13} /></Link>}>
          {(audit ?? []).length === 0 ? (
            <Empty icon={FileCheck2} title="No activity yet" />
          ) : (
            <ul>
              {(audit as any[]).map((a) => (
                <li key={a.id} className="flex items-center gap-3 border-b border-line px-5 py-2.5 last:border-b-0">
                  <Avatar name={a.profiles?.full_name ?? "System"} size={24} />
                  <p className="min-w-0 flex-1 truncate text-[13px] text-ink-2"><span className="font-medium text-ink">{a.profiles?.full_name ?? "System"}</span> {describe(a.action, a.table_name)}</p>
                  <span className="num shrink-0 text-[11.5px] text-faint">{fmtTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- Instructor ---------- */
async function InstructorHome({ supabase, profile }: { supabase: Supa; profile: Profile }) {
  const week = mondayOf();
  const { data: thisWeek } = await supabase.from("activity_logs").select("hours, sessions_led").eq("user_id", profile.id).eq("week_of", week).maybeSingle();
  const { data: recent } = await supabase.from("activity_logs").select("hours").eq("user_id", profile.id).gte("week_of", new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10));
  const hours4 = (recent ?? []).reduce((a, r: any) => a + Number(r.hours), 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="This week" value={thisWeek ? Number(thisWeek.hours).toFixed(1) : "Not logged"} sub={thisWeek ? `${thisWeek.sessions_led} sessions led` : "Add your hours for this week"} href="/log" />
        <Stat label="Last 4 weeks" value={hours4.toFixed(1)} sub="Hours logged" href="/log" />
        <Stat label="Groups" value={<Users size={22} className="text-ink-2" />} sub="Sessions and the register" href="/cohorts" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <WeekSessions supabase={supabase} mineOnly={profile.id} />
        <Panel title="Weekly log">
          <p className="text-[13px] text-muted">Each week, record your hours, the sessions you led and the topics you covered. Your coordinator reviews it and it feeds the monthly report to the board.</p>
          <Link href="/log" className="btn-primary mt-4"><NotebookPen size={15} /> {thisWeek ? "Update this week" : "Log this week"}</Link>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- Volunteer ---------- */
async function VolunteerHome({ supabase, profile }: { supabase: Supa; profile: Profile }) {
  const { data: app } = await supabase.from("volunteer_applications").select("stage, roles, created_at").eq("user_id", profile.id).maybeSingle();
  const idx = app ? STAGES.findIndex((s) => s.key === app.stage) : -1;
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Panel title="Your volunteer journey" action={app && <span className="num text-[12px] text-muted">Applied {fmtDate(app.created_at)}</span>}>
        {!app ? (
          <Empty icon={UserPlus} title="You haven't applied yet" action={<Link href="/volunteer" className="btn-primary">Start your application</Link>}>
            It takes about five minutes. You'll need two references who are not family.
          </Empty>
        ) : (
          <>
            <StageTrack index={idx} />
            <p className="mt-5 text-[13px] text-muted">
              {app.stage === "active" ? "You're cleared to serve. Thank you." : `Current step: ${STAGES[idx]?.label ?? app.stage}. We'll contact you about the next step.`}
            </p>
            <Link href="/volunteer" className="btn-secondary mt-4">View details</Link>
          </>
        )}
      </Panel>
      <Panel title="Why screening matters">
        <ul className="space-y-3 text-[13px] text-ink-2">
          <li className="flex gap-2.5"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-muted" /> Every adult who serves with young people is referenced, police-checked and trained.</li>
          <li className="flex gap-2.5"><Users size={16} className="mt-0.5 shrink-0 text-muted" /> Two screened adults are present in every session with anyone under 18.</li>
          <li className="flex gap-2.5"><Clock3 size={16} className="mt-0.5 shrink-0 text-muted" /> New volunteers serve an introductory period alongside an experienced leader.</li>
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- Parent and participant ---------- */
async function FamilyHome({ supabase, profile }: { supabase: Supa; profile: Profile }) {
  const [{ data: people }, { data: enrolments }] = await Promise.all([
    supabase.from("participants").select("id, full_name, date_of_birth, is_self, consents(revoked_at)").eq("account_id", profile.id).order("created_at"),
    supabase
      .from("enrolments")
      .select("id, status, created_at, participants!inner(full_name, account_id), cohorts(name, schedule_note, location, programs(title))")
      .eq("participants.account_id", profile.id)
      .order("created_at", { ascending: false }),
  ]);
  const kids = (people ?? []).filter((p: any) => !p.is_self) as any[];
  const parent = profile.role === "parent";

  return (
    <div className="space-y-6">
      {parent && kids.length === 0 && (
        <div className="panel flex flex-wrap items-center justify-between gap-4 border-l-2 border-l-claret p-5">
          <div>
            <p className="text-[14px] font-medium text-ink">Start by adding your child</p>
            <p className="mt-0.5 text-[13px] text-muted">Add each child aged 10 to 17 and give consent once. Then you can request places in programs.</p>
          </div>
          <Link href="/family" className="btn-primary"><UserPlus size={15} /> Add a child</Link>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Program sign-ups" bodyClass="" action={<Link href="/programs" className="btn-secondary btn-sm">Browse programs</Link>}>
          {(enrolments ?? []).length === 0 ? (
            <Empty icon={FileCheck2} title="No sign-ups yet" action={<Link href="/programs" className="btn-primary">Find a program</Link>}>
              Choose a program and request a place. Our team confirms every request.
            </Empty>
          ) : (
            <table className="tbl">
              <thead><tr><th>Participant</th><th>Program</th><th>Status</th></tr></thead>
              <tbody>
                {(enrolments as any[]).map((e) => (
                  <tr key={e.id}>
                    <td className="font-medium text-ink">{e.participants?.full_name}</td>
                    <td>{e.cohorts?.programs?.title}<div className="text-[12px] text-muted">{[e.cohorts?.name, e.cohorts?.schedule_note].filter(Boolean).join(" · ")}</div></td>
                    <td><EnrolmentBadge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        {parent ? (
          <Panel title="Your children" action={<Link href="/family" className="text-[12.5px] text-muted hover:text-ink">Manage</Link>} bodyClass="">
            {kids.length === 0 ? (
              <Empty icon={Users} title="No children added" />
            ) : (
              <ul>
                {kids.map((k) => {
                  const consent = (k.consents ?? []).some((c: any) => !c.revoked_at);
                  return (
                    <li key={k.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-b-0">
                      <Avatar name={k.full_name} />
                      <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium text-ink">{k.full_name}</p><p className="num text-[12px] text-muted">Age {ageFrom(k.date_of_birth)}</p></div>
                      {consent ? <Badge tone="ok">Consent on file</Badge> : <Badge tone="bad">No consent</Badge>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        ) : (
          <WeekSessions supabase={supabase} staffView={false} />
        )}
      </div>
      {parent && <WeekSessions supabase={supabase} staffView={false} />}
    </div>
  );
}
