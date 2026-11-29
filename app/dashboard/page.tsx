import Link from "next/link";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { isInstructor, isStaff, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Home" };

const STATUS: Record<string, string> = {
  requested: "bg-gold-light text-gold-dark", approved: "bg-[#E3EEDF] text-olive", waitlisted: "bg-[#EAE6DC] text-muted",
  withdrawn: "bg-[#EAE6DC] text-muted", declined: "bg-red-50 text-red-800",
};

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { ok } = await msg(searchParams);
  const first = profile.full_name.split(" ")[0] || "friend";

  const { data: enrolments } = await supabase
    .from("enrolments")
    .select("id, status, participants!inner(full_name, account_id), cohorts(name, schedule_note, programs(title))")
    .eq("participants.account_id", profile.id)
    .order("created_at", { ascending: false });

  const { data: vol } = await supabase.from("volunteer_applications").select("stage").eq("user_id", profile.id).maybeSingle();

  let staffCounts: { pending: number; volunteers: number } | null = null;
  if (isStaff(profile.role)) {
    const [{ count: pending }, { count: volunteers }] = await Promise.all([
      supabase.from("enrolments").select("id", { count: "exact", head: true }).eq("status", "requested"),
      supabase.from("volunteer_applications").select("id", { count: "exact", head: true }).not("stage", "in", "(active,declined,withdrawn)"),
    ]);
    staffCounts = { pending: pending ?? 0, volunteers: volunteers ?? 0 };
  }

  return (
    <Shell profile={profile}>
      <Notice ok={ok} />
      <PageHead eyebrow="Mission Hub" title={<>Welcome, <em>{first}.</em></>} lede="Everything for your programs, your family and your service, in one place." />

      {staffCounts && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <Link href="/staff/enrolments" className="card hover:border-gold"><p className="eyebrow">Waiting for you</p><p className="mt-2 font-serif text-4xl">{staffCounts.pending}</p><p className="text-sm text-muted">Enrolment requests to review</p></Link>
          <Link href="/staff/volunteers" className="card hover:border-gold"><p className="eyebrow">In screening</p><p className="mt-2 font-serif text-4xl">{staffCounts.volunteers}</p><p className="text-sm text-muted">Volunteer applications in progress</p></Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="text-2xl">Program sign-ups</h2><Link href="/programs" className="btn-gold !py-1.5">Find a program</Link></div>
          {enrolments && enrolments.length > 0 ? (
            <table className="tbl mt-4"><thead><tr><th>Participant</th><th>Program</th><th>Status</th></tr></thead><tbody>
              {enrolments.map((e: any) => (
                <tr key={e.id}><td>{e.participants?.full_name}</td><td>{e.cohorts?.programs?.title}<div className="text-xs text-muted">{e.cohorts?.name}{e.cohorts?.schedule_note ? ` · ${e.cohorts.schedule_note}` : ""}</div></td><td><span className={`pill ${STATUS[e.status]}`}>{e.status}</span></td></tr>
              ))}
            </tbody></table>
          ) : (
            <p className="mt-4 text-muted">No sign-ups yet. {profile.role === "parent" ? "Add your child under My family, then choose a program." : "Choose a program to request a place."}</p>
          )}
        </section>

        <aside className="space-y-6">
          {profile.role === "parent" && (
            <div className="card"><p className="eyebrow">Family</p><h3 className="mt-1 text-xl font-semibold">Your children</h3><p className="mt-2 text-sm text-muted">Add each child and give consent once. You approve every sign-up.</p><Link href="/family" className="btn-line mt-4">Manage family</Link></div>
          )}
          <div className="card">
            <p className="eyebrow">Serve with us</p>
            <h3 className="mt-1 text-xl font-semibold">{vol ? "Your application" : "Become a volunteer"}</h3>
            <p className="mt-2 text-sm text-muted">{vol ? `Current stage: ${vol.stage.replaceAll("_", " ")}.` : "Mentors and helpers are screened and trained before they serve."}</p>
            <Link href="/volunteer" className="btn-line mt-4">{vol ? "View progress" : "Apply"}</Link>
          </div>
          {isInstructor(profile.role) && (
            <div className="card"><p className="eyebrow">Instructors</p><h3 className="mt-1 text-xl font-semibold">Weekly activity log</h3><p className="mt-2 text-sm text-muted">Record hours, sessions led and topics each week.</p><Link href="/log" className="btn-line mt-4">Open log</Link></div>
          )}
        </aside>
      </div>
    </Shell>
  );
}
