import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Shell } from "@/components/Shell";
import { Empty, Field, Notice, PageHeader, Panel, Stat, fmtDate } from "@/components/ui";
import { NotebookPen } from "lucide-react";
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
  const { data } = await supabase.from("activity_logs").select("*").eq("user_id", profile.id).order("week_of", { ascending: false }).limit(52);
  const rows = (data ?? []) as any[];
  const total = rows.reduce((a, r) => ({ h: a.h + Number(r.hours), s: a.s + r.sessions_led, p: a.p + r.participants_reached }), { h: 0, s: 0, p: 0 });

  // Last 12 weeks, oldest first, for the chart.
  const weeks: { week: string; hours: number }[] = [];
  const start = new Date(monday() + "T12:00:00");
  for (let i = 11; i >= 0; i--) {
    const d = new Date(start); d.setDate(d.getDate() - i * 7);
    const key = d.toISOString().slice(0, 10);
    weeks.push({ week: key, hours: Number(rows.find((r) => r.week_of === key)?.hours ?? 0) });
  }
  const max = Math.max(10, ...weeks.map((w) => w.hours));

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Teaching" title="Activity log" description="A weekly record of the teaching you do. Your coordinator reviews it and it feeds the monthly report to the board." />
      <Notice ok={ok} error={error} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="Hours logged" value={total.h.toFixed(1)} sub={`Across ${rows.length} week${rows.length === 1 ? "" : "s"}`} />
        <Stat label="Sessions led" value={total.s} />
        <Stat label="Participants reached" value={total.p} sub="Sum of weekly counts" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Panel title="Log a week">
          <form action={save} className="space-y-4">
            <Field label="Week of" htmlFor="w" hint="Any date in the week. Saving the same week again updates it."><input className="input" id="w" name="week_of" type="date" defaultValue={monday()} required /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Hours" htmlFor="h"><input className="input num" id="h" name="hours" type="number" step="0.25" min="0" max="80" required /></Field>
              <Field label="Sessions" htmlFor="s"><input className="input num" id="s" name="sessions_led" type="number" min="0" defaultValue={0} /></Field>
              <Field label="Reached" htmlFor="p"><input className="input num" id="p" name="participants_reached" type="number" min="0" defaultValue={0} /></Field>
            </div>
            <Field label="Topics covered" htmlFor="t"><textarea className="input" id="t" name="topics" rows={3} required /></Field>
            <Field label="Notes" htmlFor="n" hint="Optional."><textarea className="input" id="n" name="notes" rows={2} /></Field>
            <button className="btn-primary">Save week</button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Last 12 weeks" action={<span className="num text-[12px] text-muted">hours / week</span>}>
            <div className="flex h-[140px] items-end gap-1.5" role="img" aria-label="Hours logged per week for the last 12 weeks">
              {weeks.map((w) => (
                <div key={w.week} className="group relative flex h-full flex-1 flex-col justify-end">
                  <span className={`block rounded-t-[3px] ${w.hours ? "bg-ink-2 group-hover:bg-claret" : "bg-sunken"}`} style={{ height: `${Math.max(3, (w.hours / max) * 100)}%` }} />
                  <span className="num pointer-events-none absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[11px] text-ink group-hover:block">{w.hours}</span>
                </div>
              ))}
            </div>
            <div className="num mt-2 flex justify-between text-[11px] text-faint"><span>{fmtDate(weeks[0].week)}</span><span>This week</span></div>
          </Panel>
          <Panel title="Entries" bodyClass="">
            {rows.length === 0 ? (
              <Empty icon={NotebookPen} title="No weeks logged yet">Your first entry will appear here.</Empty>
            ) : (
              <table className="tbl">
                <thead><tr><th>Week of</th><th className="text-right">Hours</th><th className="text-right">Sessions</th><th>Topics</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}><td className="num whitespace-nowrap">{fmtDate(r.week_of)}</td><td className="num text-right">{Number(r.hours).toFixed(2)}</td><td className="num text-right">{r.sessions_led}</td><td className="max-w-[320px] truncate">{r.topics}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>
      </div>
    </Shell>
  );
}
