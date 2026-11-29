import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Sessions" };
const enc = encodeURIComponent;
const ROLES = ["instructor", "staff", "admin"] as const;

async function addSession(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const cohort_id = String(fd.get("cohort_id"));
  const when = String(fd.get("starts_at") || "");
  if (!when) redirect(`/cohorts/${cohort_id}?error=${enc("Choose a date and time.")}`);
  const second = String(fd.get("second_adult_id") || "") || null;
  const { error } = await supabase.from("sessions").insert({
    cohort_id, starts_at: new Date(when).toISOString(), topic: String(fd.get("topic") || ""), lead_id: profile.id, second_adult_id: second,
  });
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
  if (error) redirect(`/cohorts/${cohort_id}?error=${enc(error.message)}`);
  revalidatePath(`/cohorts/${cohort_id}`);
  redirect(`/cohorts/${cohort_id}?ok=${enc("Attendance saved.")}`);
}

export default async function Cohort({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const { ok, error } = await msg(searchParams);
  const [{ data: cohort }, { data: roster }, { data: sessions }, { data: adults }] = await Promise.all([
    supabase.from("cohorts").select("id, name, schedule_note, location, programs(title)").eq("id", id).single(),
    supabase.from("enrolments").select("participant_id, participants(full_name)").eq("cohort_id", id).eq("status", "approved"),
    supabase.from("sessions").select("id, starts_at, topic, attendance(participant_id, present)").eq("cohort_id", id).order("starts_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name").in("role", ["instructor", "staff", "admin", "volunteer"]).order("full_name"),
  ]);
  if (!cohort) redirect("/cohorts");
  const c: any = cohort;

  return (
    <Shell profile={profile}>
      <p className="mb-4 text-sm"><Link href="/cohorts" className="underline">All groups</Link></p>
      <PageHead eyebrow={c.programs?.title ?? "Group"} title={c.name} lede={[c.schedule_note, c.location].filter(Boolean).join(" · ")} />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          {(sessions ?? []).map((s: any) => {
            const marks = new Map((s.attendance ?? []).map((a: any) => [a.participant_id, a.present]));
            return (
              <form key={s.id} action={markAttendance} className="card">
                <input type="hidden" name="cohort_id" value={id} /><input type="hidden" name="session_id" value={s.id} />
                <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-semibold">{new Date(s.starts_at).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Toronto" })}</h3><span className="text-sm text-muted">{s.topic}</span></div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(roster ?? []).map((r: any) => (
                    <label key={r.participant_id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                      <input type="hidden" name="participant" value={r.participant_id} />
                      <input type="checkbox" name="present" value={r.participant_id} defaultChecked={marks.get(r.participant_id) === true} /> {r.participants?.full_name}
                    </label>
                  ))}
                  {(roster ?? []).length === 0 && <p className="text-sm text-muted">No approved participants yet.</p>}
                </div>
                {(roster ?? []).length > 0 && <button className="btn-gold mt-4 !py-1.5">Save attendance</button>}
              </form>
            );
          })}
          {(sessions ?? []).length === 0 && <p className="text-muted">No sessions yet.</p>}
        </section>
        <form action={addSession} className="card space-y-3">
          <input type="hidden" name="cohort_id" value={id} />
          <h2 className="text-2xl">Add a session</h2>
          <div><label className="label" htmlFor="sa">Date and time</label><input id="sa" type="datetime-local" name="starts_at" className="input" required /></div>
          <div><label className="label" htmlFor="tp">Topic</label><input id="tp" name="topic" className="input" /></div>
          <div><label className="label" htmlFor="sd">Second adult present</label><select id="sd" name="second_adult_id" className="input"><option value="">Choose</option>{(adults ?? []).filter((a) => a.id !== profile.id).map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}</select><p className="mt-1 text-xs text-muted">The two-adult rule applies to every group with anyone under 18.</p></div>
          <button className="btn-gold w-full">Add session</button>
        </form>
      </div>
    </Shell>
  );
}
