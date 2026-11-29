import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { requireProfile, type Role } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "People" };
const enc = encodeURIComponent;
const ROLES: Role[] = ["learner", "parent", "volunteer", "instructor", "staff", "admin"];

async function setRole(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["admin"] });
  const id = String(fd.get("id")); const role = String(fd.get("role")) as Role;
  if (!ROLES.includes(role)) redirect("/staff/people");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) redirect(`/staff/people?error=${enc(error.message)}`);
  revalidatePath("/staff/people");
  redirect(`/staff/people?ok=${enc("Role updated.")}`);
}

export default async function People({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const [{ data: people }, { data: logs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, role, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("activity_logs").select("user_id, week_of, hours, sessions_led, participants_reached, topics, profiles(full_name)").order("week_of", { ascending: false }).limit(100),
  ]);
  const admin = profile.role === "admin";

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Staff" title={<>People and <em>roles.</em></>} lede={admin ? "Only administrators can change roles. Every change is recorded in the audit log." : "Ask an administrator to change a role."} />
      <Notice ok={ok} error={error} />
      <div className="card overflow-x-auto">
        <table className="tbl"><thead><tr><th>Name</th><th>Phone</th><th>Joined</th><th>Role</th></tr></thead><tbody>
          {(people ?? []).map((p) => (
            <tr key={p.id}><td>{p.full_name || "(no name)"}</td><td>{p.phone}</td><td>{p.created_at.slice(0, 10)}</td>
              <td>{admin && p.id !== profile.id ? (
                <form action={setRole} className="flex gap-2"><input type="hidden" name="id" value={p.id} /><select name="role" defaultValue={p.role} className="input !w-auto !py-1.5">{ROLES.map((r) => <option key={r}>{r}</option>)}</select><button className="btn-line !py-1.5">Save</button></form>
              ) : p.role}</td></tr>
          ))}
        </tbody></table>
      </div>
      <h2 className="mt-10 text-2xl">Instructor activity</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="tbl"><thead><tr><th>Week of</th><th>Instructor</th><th>Hours</th><th>Sessions</th><th>Reached</th><th>Topics</th></tr></thead><tbody>
          {(logs ?? []).map((l: any, i) => <tr key={i}><td className="whitespace-nowrap">{l.week_of}</td><td>{l.profiles?.full_name}</td><td>{l.hours}</td><td>{l.sessions_led}</td><td>{l.participants_reached}</td><td>{l.topics}</td></tr>)}
          {(logs ?? []).length === 0 && <tr><td colSpan={6} className="text-muted">No entries yet.</td></tr>}
        </tbody></table>
      </div>
    </Shell>
  );
}
