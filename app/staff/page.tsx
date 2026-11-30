import { Shell } from "@/components/Shell";
import { PageHeader, Panel, Stat, fmtDate } from "@/components/ui";
import { requireProfile } from "@/lib/auth";

export const metadata = { title: "Reports" };

export default async function Reports() {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const since = new Date(Date.now() - 84 * 864e5).toISOString().slice(0, 10);
  const [{ data: enrol }, { data: programs }, { data: logs }, { data: att }, { count: kids }, { count: consents }] = await Promise.all([
    supabase.from("enrolments").select("status, cohorts(program_id)"),
    supabase.from("programs").select("id, title").order("sort"),
    supabase.from("activity_logs").select("week_of, hours, sessions_led, participants_reached, profiles(full_name)").gte("week_of", since).order("week_of"),
    supabase.from("attendance").select("present"),
    supabase.from("participants").select("id", { count: "exact", head: true }),
    supabase.from("consents").select("id", { count: "exact", head: true }).is("revoked_at", null),
  ]);
  const { data: interest } = await supabase.from("program_interests").select("program_id");
  const byProgram = ((programs ?? []) as any[]).map((p) => {
    const rows = ((enrol ?? []) as any[]).filter((e) => e.cohorts?.program_id === p.id);
    return { title: p.title, approved: rows.filter((r) => r.status === "approved").length, waiting: rows.filter((r) => r.status === "requested" || r.status === "waitlisted").length + ((interest ?? []) as any[]).filter((x) => x.program_id === p.id).length };
  });
  const maxP = Math.max(1, ...byProgram.map((b) => b.approved + b.waiting));
  const weeks = new Map<string, number>();
  ((logs ?? []) as any[]).forEach((l) => weeks.set(l.week_of, (weeks.get(l.week_of) ?? 0) + Number(l.hours)));
  const wk = [...weeks.entries()];
  const maxW = Math.max(10, ...wk.map(([, h]) => h));
  const present = ((att ?? []) as any[]).filter((a) => a.present).length;
  const rate = (att ?? []).length ? Math.round((present / (att ?? []).length) * 100) : null;
  const totalHours = ((logs ?? []) as any[]).reduce((a, l) => a + Number(l.hours), 0);

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Administration" title="Reports" description="The figures behind the monthly report to the board. Everything here comes from the records in Mission Hub." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Participants" value={kids ?? 0} />
        <Stat label="Consents on file" value={consents ?? 0} />
        <Stat label="Attendance rate" value={rate === null ? "No data" : `${rate}%`} sub={`${(att ?? []).length} marks recorded`} />
        <Stat label="Teaching, 12 weeks" value={totalHours.toFixed(1)} sub="Hours logged by instructors" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Enrolment by program" action={<span className="flex gap-3 text-[11.5px] text-muted"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-ink-2" />Approved</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-line-2" />Waiting or interested</span></span>}>
          <ul className="space-y-3">
            {byProgram.map((b) => (
              <li key={b.title} className="grid grid-cols-[minmax(0,150px)_1fr_48px] items-center gap-3 text-[13px]">
                <span className="truncate text-ink-2">{b.title}</span>
                <span className="flex h-2.5 overflow-hidden rounded-sm bg-sunken">
                  <span className="bg-ink-2" style={{ width: `${(b.approved / maxP) * 100}%` }} />
                  <span className="bg-line-2" style={{ width: `${(b.waiting / maxP) * 100}%` }} />
                </span>
                <span className="num text-right text-ink">{b.approved}<span className="text-faint">+{b.waiting}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Teaching hours per week" action={<span className="num text-[12px] text-muted">last 12 weeks</span>}>
          {wk.length === 0 ? <p className="py-10 text-center text-[13px] text-muted">No hours logged in the last 12 weeks.</p> : (
            <>
              <div className="flex h-[150px] items-end gap-1.5">
                {wk.map(([w, h]) => <div key={w} className="flex h-full flex-1 flex-col justify-end" title={`${fmtDate(w)}: ${h} h`}><span className="block rounded-t-[3px] bg-ink-2" style={{ height: `${Math.max(3, (h / maxW) * 100)}%` }} /></div>)}
              </div>
              <div className="num mt-2 flex justify-between text-[11px] text-faint"><span>{fmtDate(wk[0][0])}</span><span>{fmtDate(wk[wk.length - 1][0])}</span></div>
            </>
          )}
        </Panel>
      </div>
      <Panel title="Instructor entries" className="mt-6" bodyClass="">
        <table className="tbl">
          <thead><tr><th>Week of</th><th>Instructor</th><th className="text-right">Hours</th><th className="text-right">Sessions</th><th className="text-right">Reached</th></tr></thead>
          <tbody>
            {((logs ?? []) as any[]).slice().reverse().slice(0, 20).map((l, i) => (
              <tr key={i}><td className="num">{fmtDate(l.week_of)}</td><td>{l.profiles?.full_name}</td><td className="num text-right">{Number(l.hours).toFixed(2)}</td><td className="num text-right">{l.sessions_led}</td><td className="num text-right">{l.participants_reached}</td></tr>
            ))}
            {(logs ?? []).length === 0 && <tr><td colSpan={5} className="py-8 text-center text-muted">No entries yet.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </Shell>
  );
}
