import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Activity log" };
const enc = encodeURIComponent;
const ROLES = ["instructor", "staff", "admin"] as const;

const Entry = z.object({
  week_of: z.string().min(8),
  hours: z.coerce.number().min(0).max(80),
  sessions_led: z.coerce.number().int().min(0).max(100),
  participants_reached: z.coerce.number().int().min(0).max(10000),
  topics: z.string().trim().min(3, "List the topics covered").max(1000),
  notes: z.string().max(2000).optional(),
});

function monday(d = new Date()) {
  const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day);
  return x.toISOString().slice(0, 10);
}

async function save(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const p = Entry.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/log?error=${enc(p.error.issues[0].message)}`);
  const week_of = monday(new Date(p.data.week_of + "T12:00:00"));
  const { error } = await supabase.from("activity_logs").upsert({ ...p.data, week_of, user_id: profile.id }, { onConflict: "user_id,week_of" });
  if (error) redirect(`/log?error=${enc(error.message)}`);
  revalidatePath("/log");
  redirect(`/log?ok=${enc("Week saved.")}`);
}

export default async function Log({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: [...ROLES] });
  const { ok, error } = await msg(searchParams);
  const { data: rows } = await supabase.from("activity_logs").select("*").eq("user_id", profile.id).order("week_of", { ascending: false }).limit(52);
  const total = (rows ?? []).reduce((a, r) => ({ h: a.h + Number(r.hours), s: a.s + r.sessions_led }), { h: 0, s: 0 });

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Instructors" title={<>Weekly <em>activity log.</em></>} lede="A simple record of the teaching you do each week. Your coordinator reviews it and it feeds our monthly report to the board." />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 lg:grid-cols-5">
        <form action={save} className="card space-y-4 lg:col-span-2">
          <h2 className="text-2xl">Log a week</h2>
          <div><label className="label" htmlFor="w">Week of</label><input className="input" id="w" name="week_of" type="date" defaultValue={monday()} required /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label" htmlFor="h">Hours</label><input className="input" id="h" name="hours" type="number" step="0.25" min="0" max="80" required /></div>
            <div><label className="label" htmlFor="s">Sessions</label><input className="input" id="s" name="sessions_led" type="number" min="0" defaultValue={0} /></div>
            <div><label className="label" htmlFor="p">Reached</label><input className="input" id="p" name="participants_reached" type="number" min="0" defaultValue={0} /></div>
          </div>
          <div><label className="label" htmlFor="t">Topics covered</label><textarea className="input" id="t" name="topics" rows={3} required /></div>
          <div><label className="label" htmlFor="n">Notes (optional)</label><textarea className="input" id="n" name="notes" rows={2} /></div>
          <button className="btn-gold">Save week</button>
          <p className="text-xs text-muted">Saving the same week again updates it.</p>
        </form>
        <section className="card lg:col-span-3">
          <div className="flex flex-wrap gap-6"><div><p className="font-serif text-3xl">{total.h.toFixed(1)}</p><p className="text-xs text-muted">Hours logged</p></div><div><p className="font-serif text-3xl">{total.s}</p><p className="text-xs text-muted">Sessions led</p></div></div>
          <table className="tbl mt-6"><thead><tr><th>Week of</th><th>Hours</th><th>Sessions</th><th>Topics</th></tr></thead><tbody>
            {(rows ?? []).map((r) => <tr key={r.id}><td className="whitespace-nowrap">{r.week_of}</td><td>{r.hours}</td><td>{r.sessions_led}</td><td>{r.topics}</td></tr>)}
            {(rows ?? []).length === 0 && <tr><td colSpan={4} className="text-muted">No weeks logged yet.</td></tr>}
          </tbody></table>
        </section>
      </div>
    </Shell>
  );
}
