import Link from "next/link";
import { PageHead, Shell } from "@/components/Shell";
import { requireProfile } from "@/lib/auth";

export const metadata = { title: "Staff" };

export default async function Staff() {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const [{ count: req }, { count: vol }, { count: kids }, { data: logs }] = await Promise.all([
    supabase.from("enrolments").select("id", { count: "exact", head: true }).eq("status", "requested"),
    supabase.from("volunteer_applications").select("id", { count: "exact", head: true }).not("stage", "in", "(active,declined,withdrawn)"),
    supabase.from("participants").select("id", { count: "exact", head: true }),
    supabase.from("activity_logs").select("hours, sessions_led, participants_reached, week_of").gte("week_of", new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 10)),
  ]);
  const month = (logs ?? []).reduce((a, r) => ({ h: a.h + Number(r.hours), s: a.s + r.sessions_led, p: a.p + r.participants_reached }), { h: 0, s: 0, p: 0 });
  const tiles = [
    { href: "/staff/enrolments", k: "Enrolment requests", v: req ?? 0, d: "Approve, waitlist or decline" },
    { href: "/staff/volunteers", k: "Volunteers in screening", v: vol ?? 0, d: "References, checks, training" },
    { href: "/cohorts", k: "Participants", v: kids ?? 0, d: "Groups, sessions and attendance" },
    { href: "/staff/people", k: "Teaching hours, last 30 days", v: month.h.toFixed(1), d: `${month.s} sessions · ${month.p} reached` },
  ];
  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Staff" title={<>Run the <em>mission.</em></>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => <Link key={t.k} href={t.href} className="card hover:border-gold"><p className="eyebrow">{t.k}</p><p className="mt-2 font-serif text-4xl">{t.v}</p><p className="text-sm text-muted">{t.d}</p></Link>)}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="btn-ink" href="/cohorts">Groups and attendance</Link>
        <Link className="btn-line" href="/staff/people">People and roles</Link>
      </div>
    </Shell>
  );
}
