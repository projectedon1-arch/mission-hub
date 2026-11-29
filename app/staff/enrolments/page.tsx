import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { ageFrom, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Enrolments" };
const enc = encodeURIComponent;
const ALLOWED = ["approved", "waitlisted", "declined", "withdrawn"];

async function decide(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  const id = String(fd.get("id")); const status = String(fd.get("status"));
  if (!ALLOWED.includes(status)) redirect("/staff/enrolments");
  const { error } = await supabase.from("enrolments").update({ status, note: String(fd.get("note") || "") || null }).eq("id", id);
  if (error) redirect(`/staff/enrolments?error=${enc(error.message)}`);
  revalidatePath("/staff/enrolments");
  redirect(`/staff/enrolments?ok=${enc("Updated.")}`);
}

export default async function Enrolments({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const sp = await searchParams;
  const filter = typeof sp.status === "string" ? sp.status : "requested";
  let q = supabase.from("enrolments")
    .select("id, status, created_at, note, participants(full_name, date_of_birth, support_needs, profiles(full_name, phone)), cohorts(name, programs(title))")
    .order("created_at");
  if (filter !== "all") q = q.eq("status", filter);
  const { data } = await q;

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Staff" title={<>Enrolment <em>requests.</em></>} />
      <Notice ok={ok} error={error} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {["requested", "approved", "waitlisted", "declined", "withdrawn", "all"].map((s) => <a key={s} href={`?status=${s}`} className={`pill border ${filter === s ? "border-ink bg-ink text-paper" : "border-line"}`}>{s}</a>)}
      </div>
      <div className="card overflow-x-auto">
        <table className="tbl"><thead><tr><th>Participant</th><th>Program</th><th>Account</th><th>Decision</th></tr></thead><tbody>
          {(data ?? []).map((e: any) => (
            <tr key={e.id}>
              <td><b>{e.participants?.full_name}</b><div className="text-xs text-muted">Age {e.participants && ageFrom(e.participants.date_of_birth)}</div>{e.participants?.support_needs && <div className="mt-1 text-xs">Support: {e.participants.support_needs}</div>}</td>
              <td>{e.cohorts?.programs?.title}<div className="text-xs text-muted">{e.cohorts?.name}</div></td>
              <td>{e.participants?.profiles?.full_name}<div className="text-xs text-muted">{e.participants?.profiles?.phone}</div></td>
              <td>
                <form action={decide} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={e.id} />
                  <select name="status" defaultValue={e.status === "requested" ? "approved" : e.status} className="input !w-auto !py-1.5">
                    {ALLOWED.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input name="note" placeholder="Note (optional)" defaultValue={e.note ?? ""} className="input !w-40 !py-1.5" />
                  <button className="btn-gold !py-1.5">Save</button>
                </form>
              </td>
            </tr>
          ))}
          {(data ?? []).length === 0 && <tr><td colSpan={4} className="text-muted">Nothing here.</td></tr>}
        </tbody></table>
      </div>
    </Shell>
  );
}
