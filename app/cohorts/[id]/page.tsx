import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { CalendarPlus, ClipboardCheck, Users } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Avatar, Badge, Empty, Field, Notice, PageHeader, Panel, fmtDate, fmtDay, fmtTime } from "@/components/ui";
import { ageFrom, isStaff, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Group" };
const enc = encodeURIComponent;
const ROLES = ["instructor", "staff", "admin"] as const;

async function addSession(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const cohort_id = String(fd.get("cohort_id"));
  const when = String(fd.get("starts_at") || "");
  if (!when) redirect(`/cohorts/${cohort_id}?error=${enc("Choose a date and time.")}`);
  const second = String(fd.get("second_adult_id") || "") || null;
  // datetime-local has no zone: treat it as Toronto time.
  const local = new Date(when + ":00");
  const offset = new Date(local.toLocaleString("en-US", { timeZone: "America/Toronto" })).getTime() - local.getTime();
  const startsAt = new Date(local.getTime() - offset).toISOString();
  const { error } = await supabase.from("sessions").insert({ cohort_id, starts_at: startsAt, topic: String(fd.get("topic") || ""), lead_id: profile.id, second_adult_id: second });
  if (error) redirect(`/cohorts/${cohort_id}?error=${enc(error.message)}`);
  revalidatePath(`/cohorts/${cohort_id}`);
  redirect(`/cohorts/${cohort_id}?ok=${enc("Session added.")}`);
}

async function markAttendance(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const cohort_id = String(fd.get("cohort_id"));
  const session_id = String(fd.get("session_id"));
  const ids = fd.getAll("participant").map(String);
  const present = new Set(fd.getAll("present").map(String));
  const rows = ids.map((participant_id) => ({ session_id, participant_id, present: present.has(participant_id), marked_by: profile.id, marked_at: new Date().toISOString() }));
  const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "session_id,participant_id" });
  if (error) redirect(`/cohorts/${cohort_id}?tab=sessions&error=${enc(error.message)}`);
  revalidatePath(`/cohorts/${cohort_id}`);
  redirect(`/cohorts/${cohort_id}?tab=register&ok=${enc("Attendance saved.")}`);
}

const TABS = [
  { key: "sessions", label: "Sessions" },
  { key: "register", label: "Register" },
  { key: "roster", label: "Roster" },
] as const;

export default async function Cohort({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const { ok, error } = await msg(searchParams);
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "sessions";

  const [{ data: cohort }, { data: roster }, { data: sessions }, { data: adults }] = await Promise.all([
    supabase.from("cohorts").select("id, name, starts_on, ends_on, schedule_note, location, programs(title, slug)").eq("id", id).maybeSingle(),
    supabase.from("enrolments").select("participant_id, participants(full_name, date_of_birth, support_needs)").eq("cohort_id", id).eq("status", "approved"),
    supabase.from("sessions").select("id, starts_at, topic, lead_id, second_adult_id, attendance(participant_id, present)").eq("cohort_id", id).order("starts_at"),
    supabase.from("profiles").select("id, full_name, role").in("role", ["instructor", "staff", "admin", "volunteer"]).order("full_name"),
  ]);
  if (!cohort) redirect("/cohorts");
  const c = cohort as any;
  const people = ((roster ?? []) as any[]).sort((a, b) => a.participants?.full_name.localeCompare(b.participants?.full_name));
  const all = (sessions ?? []) as any[];
  const now = Date.now();
  const upcoming = all.filter((s) => new Date(s.starts_at).getTime() >= now);
  const past = all.filter((s) => new Date(s.starts_at).getTime() < now).reverse();
  const nameOf = (pid: string | null) => (adults ?? []).find((a: any) => a.id === pid)?.full_name;

  return (
    <Shell profile={profile}>
      <PageHeader
        crumbs={[{ href: "/cohorts", label: "Groups" }]}
        kicker={c.programs?.title}
        title={c.name}
        description={[c.schedule_note, c.location, c.starts_on && `${fmtDate(c.starts_on)}${c.ends_on ? ` to ${fmtDate(c.ends_on)}` : ""}`].filter(Boolean).join(" · ")}
        actions={<><Badge>{people.length} enrolled</Badge><Badge>{all.length} sessions</Badge></>}
      />
      <Notice ok={ok} error={error} />

      <div className="mb-5 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link key={t.key} href={`/cohorts/${id}?tab=${t.key}`} aria-current={t.key === tab ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-[13px] ${t.key === tab ? "border-claret font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "sessions" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <Panel title="Upcoming" bodyClass="">
              {upcoming.length === 0 ? <Empty icon={CalendarPlus} title="No upcoming sessions">Add the next session with the form.</Empty> : (
                <ul>{upcoming.map((s) => <SessionRow key={s.id} s={s} lead={nameOf(s.lead_id)} second={nameOf(s.second_adult_id)} />)}</ul>
              )}
            </Panel>
            <Panel title="Take attendance" bodyClass="">
              {past.length === 0 ? <Empty icon={ClipboardCheck} title="Nothing to mark yet">Past sessions appear here so you can mark who attended.</Empty> : (
                <ul>
                  {past.slice(0, 8).map((s) => {
                    const marks = new Map((s.attendance ?? []).map((a: any) => [a.participant_id, a.present]));
                    const marked = (s.attendance ?? []).length > 0;
                    return (
                      <li key={s.id} className="border-b border-line last:border-b-0">
                        <details>
                          <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-3 hover:bg-[#FBFBF9] [&::-webkit-details-marker]:hidden">
                            <span className="num w-[120px] shrink-0 text-[12.5px] text-ink">{fmtDay(s.starts_at)}</span>
                            <span className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{s.topic || "Session"}</span>
                            {marked ? <Badge tone="ok">{(s.attendance ?? []).filter((a: any) => a.present).length} of {people.length} present</Badge> : <Badge tone="warn">Not marked</Badge>}
                          </summary>
                          <form action={markAttendance} className="border-t border-line bg-paper px-5 py-4">
                            <input type="hidden" name="cohort_id" value={id} /><input type="hidden" name="session_id" value={s.id} />
                            {people.length === 0 ? <p className="text-[13px] text-muted">No approved participants in this group.</p> : (
                              <div className="grid gap-1.5 sm:grid-cols-2">
                                {people.map((r) => (
                                  <label key={r.participant_id} className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2 text-[13px] has-[:checked]:border-ok/40 has-[:checked]:bg-ok-wash">
                                    <input type="hidden" name="participant" value={r.participant_id} />
                                    <input type="checkbox" name="present" value={r.participant_id} defaultChecked={marks.get(r.participant_id) === true} className="accent-[#2D6A4F]" />
                                    {r.participants?.full_name}
                                  </label>
                                ))}
                              </div>
                            )}
                            {people.length > 0 && <button className="btn-primary btn-sm mt-3">Save attendance</button>}
                          </form>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
          <Panel title="Add a session">
            <form action={addSession} className="space-y-4">
              <input type="hidden" name="cohort_id" value={id} />
              <Field label="Date and time" htmlFor="sa" hint="Toronto time."><input id="sa" type="datetime-local" name="starts_at" className="input" required /></Field>
              <Field label="Topic" htmlFor="tp"><input id="tp" name="topic" className="input" placeholder="For example: Budgeting basics" /></Field>
              <Field label="Second adult present" htmlFor="sd" hint="The two-adult rule applies to every group with anyone under 18.">
                <select id="sd" name="second_adult_id" className="input"><option value="">Choose a screened adult</option>{(adults ?? []).filter((a: any) => a.id !== profile.id).map((a: any) => <option key={a.id} value={a.id}>{a.full_name}</option>)}</select>
              </Field>
              <button className="btn-primary w-full">Add session</button>
            </form>
          </Panel>
        </div>
      )}

      {tab === "register" && <Register people={people} sessions={all.filter((s) => new Date(s.starts_at).getTime() < now).slice(-12)} />}

      {tab === "roster" && (
        <Panel title="Roster" bodyClass="" action={<span className="num text-[12px] text-muted">{people.length} approved</span>}>
          {people.length === 0 ? <Empty icon={Users} title="No one enrolled yet">{isStaff(profile.role) ? "Approve requests under Enrolments." : "Staff approve requests from families."}</Empty> : (
            <table className="tbl">
              <thead><tr><th>Participant</th><th className="text-right">Age</th><th>Support needs</th><th className="text-right">Attendance</th></tr></thead>
              <tbody>
                {people.map((r) => {
                  const marks = all.flatMap((s) => (s.attendance ?? []).filter((a: any) => a.participant_id === r.participant_id));
                  const rate = marks.length ? Math.round((marks.filter((m: any) => m.present).length / marks.length) * 100) : null;
                  return (
                    <tr key={r.participant_id}>
                      <td><span className="flex items-center gap-2.5"><Avatar name={r.participants?.full_name} size={26} /><span className="font-medium text-ink">{r.participants?.full_name}</span></span></td>
                      <td className="num text-right">{ageFrom(r.participants?.date_of_birth)}</td>
                      <td className="text-[12.5px]">{r.participants?.support_needs || <span className="text-faint">None noted</span>}</td>
                      <td className="num text-right">{rate === null ? <span className="text-faint">No data</span> : `${rate}%`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Panel>
      )}
    </Shell>
  );
}

function SessionRow({ s, lead, second }: { s: any; lead?: string; second?: string }) {
  return (
    <li className="grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-4 border-b border-line px-5 py-3 last:border-b-0">
      <div className="leading-tight"><p className="num text-[12px] text-muted">{fmtDay(s.starts_at)}</p><p className="num text-[14px] font-medium text-ink">{fmtTime(s.starts_at)}</p></div>
      <div className="min-w-0"><p className="truncate text-[13.5px] text-ink">{s.topic || "Session"}</p><p className="truncate text-[12px] text-muted">{[lead, second].filter(Boolean).join(" and ") || "No leaders set"}</p></div>
      {s.lead_id && s.second_adult_id ? <Badge tone="ok">2 adults</Badge> : <Badge tone="bad">Second adult needed</Badge>}
    </li>
  );
}

function Register({ people, sessions }: { people: any[]; sessions: any[] }) {
  if (people.length === 0 || sessions.length === 0)
    return <div className="panel"><Empty icon={ClipboardCheck} title="The register fills in as you mark attendance">Each row is a participant and each column a past session.</Empty></div>;
  return (
    <section className="panel overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th className="sticky left-0 border-b border-line bg-[#FAFAF8] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-muted">Participant</th>
            {sessions.map((s) => (
              <th key={s.id} className="border-b border-l border-line bg-[#FAFAF8] px-2 py-2.5 text-center font-mono text-[10.5px] font-normal text-muted" title={s.topic}>
                {new Date(s.starts_at).toLocaleDateString("en-CA", { timeZone: "America/Toronto", month: "short", day: "numeric" })}
              </th>
            ))}
            <th className="border-b border-l border-line bg-[#FAFAF8] px-4 py-2.5 text-right font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-muted">Rate</th>
          </tr>
        </thead>
        <tbody>
          {people.map((r) => {
            let p = 0, m = 0;
            return (
              <tr key={r.participant_id} className="hover:bg-[#FBFBF9]">
                <td className="sticky left-0 whitespace-nowrap border-b border-line bg-surface px-4 py-2.5 font-medium text-ink">{r.participants?.full_name}</td>
                {sessions.map((s) => {
                  const a = (s.attendance ?? []).find((x: any) => x.participant_id === r.participant_id);
                  if (a) { m++; if (a.present) p++; }
                  return (
                    <td key={s.id} className="border-b border-l border-line px-2 py-2.5 text-center">
                      {!a ? <span className="text-faint" title="Not marked">·</span> : a.present
                        ? <span className="inline-block h-3 w-3 rounded-[3px] bg-ok" title="Present" />
                        : <span className="inline-block h-3 w-3 rounded-[3px] border border-bad/60" title="Absent" />}
                    </td>
                  );
                })}
                <td className="num border-b border-l border-line px-4 py-2.5 text-right text-ink">{m ? `${Math.round((p / m) * 100)}%` : "No data"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex gap-5 border-t border-line px-4 py-2.5 text-[12px] text-muted">
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-ok" /> Present</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-[3px] border border-bad/60" /> Absent</span>
        <span className="flex items-center gap-1.5"><span className="text-faint">·</span> Not marked</span>
      </div>
    </section>
  );
}
