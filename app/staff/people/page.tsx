import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Search } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Avatar, Badge, Field, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { ShareLink } from "@/components/ShareLink";
import { TEAM_POSITIONS } from "@/lib/volunteer";
import { ROLE_LABEL, requireProfile, type Role } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "People and roles" };
const enc = encodeURIComponent;
const ROLES: Role[] = ["learner", "parent", "volunteer", "instructor", "staff", "admin"];

async function setRole(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["admin"] });
  const id = String(fd.get("id"));
  const role = String(fd.get("role")) as Role;
  if (!ROLES.includes(role)) redirect("/staff/people");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) redirect(`/staff/people?error=${enc(error.message)}`);
  revalidatePath("/staff/people");
  redirect(`/staff/people?ok=${enc("Role updated and recorded in the audit log.")}`);
}

async function invite(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["admin"] });
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const pos = String(fd.get("position") || "");
  const match = TEAM_POSITIONS.find((p) => p.name === pos);
  const role = pos === "__admin" ? "admin" : match?.role;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(`/staff/people?error=${enc("Enter a valid email address.")}`);
  if (!role) redirect(`/staff/people?error=${enc("Choose the position they were accepted for.")}`);
  const { error } = await supabase.from("team_invites").upsert({ email, role, position: match?.name ?? null, full_name: String(fd.get("full_name") || "").trim() || null, accepted_at: null });
  if (error) redirect(`/staff/people?error=${enc(error.message)}`);
  revalidatePath("/staff/people");
  redirect(`/staff/people?ok=${enc(`Invite saved. Send ${email} the sign-up link below.`)}`);
}

async function cancelInvite(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["admin"] });
  await supabase.from("team_invites").delete().eq("email", String(fd.get("email")));
  revalidatePath("/staff/people");
  redirect(`/staff/people?ok=${enc("Invite cancelled.")}`);
}

export default async function People({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const sp = await searchParams;
  const role = ROLES.includes(sp.role as Role) ? (sp.role as Role) : null;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  let query = supabase.from("profiles").select("id, full_name, phone, role, created_at").order("full_name").limit(500);
  if (role) query = query.eq("role", role);
  if (q) query = query.ilike("full_name", `%${q.replace(/[%_]/g, "")}%`);
  const admin = profile.role === "admin";
  const [{ data: people }, { data: all }, { data: invites }] = await Promise.all([
    query,
    supabase.from("profiles").select("role"),
    admin ? supabase.from("team_invites").select("email, full_name, role, position, created_at").is("accepted_at", null).order("created_at", { ascending: false }) : Promise.resolve({ data: [] as any[] }),
  ]);
  const count = (r: Role) => (all ?? []).filter((p: any) => p.role === r).length;

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Administration" title="People and roles" description={admin ? "Only administrators can change roles. Every change is recorded in the audit log." : "Ask an administrator to change someone's role."} />
      <Notice ok={ok} error={error} />
      {admin && (
        <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Panel title="Invite an accepted applicant">
            <form action={invite} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Email" htmlFor="ie"><input id="ie" name="email" type="email" className="input" required /></Field>
                <Field label="Name (optional)" htmlFor="in"><input id="in" name="full_name" className="input" /></Field>
              </div>
              <Field label="Accepted for" htmlFor="ir" hint="Sets their portal role and opens their screening record.">
                <select id="ir" name="position" className="input" defaultValue="" required>
                  <option value="" disabled>Choose a position</option>
                  {TEAM_POSITIONS.map((p) => <option key={p.name} value={p.name}>{p.name} ({ROLE_LABEL[p.role]})</option>)}
                  <option value="__admin">Administrator</option>
                </select>
              </Field>
              <button className="btn-primary">Save invite</button>
            </form>
          </Panel>
          <Panel title="Waiting to join" bodyClass="" action={<span className="num text-[12px] text-muted">{(invites ?? []).length}</span>}>
            <div className="border-b border-line px-5 py-4">
              <p className="mb-2 text-[12.5px] text-muted">Send invited people this link. When they sign up with the invited email, their role is applied automatically.</p>
              <ShareLink path="/sign-up?as=team" subject="Your Mission Hub invite" message="You're invited to join the Anointed Mission team on Mission Hub. Create your account with this email address here:" />
            </div>
            {(invites ?? []).length === 0 ? <p className="px-5 py-6 text-[13px] text-muted">No open invites.</p> : (
              <table className="tbl"><tbody>
                {(invites as any[]).map((i) => (
                  <tr key={i.email}><td><span className="font-medium text-ink">{i.full_name || i.email}</span>{i.full_name && <div className="text-[12px] text-muted">{i.email}</div>}</td><td>{i.position ?? ROLE_LABEL[i.role as Role]}</td><td className="num text-[12px]">{fmtDate(i.created_at)}</td>
                    <td className="text-right"><form action={cancelInvite}><input type="hidden" name="email" value={i.email} /><button className="btn-ghost btn-sm">Cancel</button></form></td></tr>
                ))}
              </tbody></table>
            )}
          </Panel>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Link href="/staff/people" className={`rounded-md border px-3 py-1.5 text-[12.5px] ${!role ? "border-ink bg-ink text-white" : "border-line-2 bg-surface text-ink-2 hover:bg-sunken"}`}>Everyone <span className="num ml-1 text-[11px] opacity-60">{(all ?? []).length}</span></Link>
          {ROLES.map((r) => (
            <Link key={r} href={`/staff/people?role=${r}`} className={`rounded-md border px-3 py-1.5 text-[12.5px] ${role === r ? "border-ink bg-ink text-white" : "border-line-2 bg-surface text-ink-2 hover:bg-sunken"}`}>
              {ROLE_LABEL[r]} <span className="num ml-1 text-[11px] opacity-60">{count(r)}</span>
            </Link>
          ))}
        </div>
        <form className="relative" role="search">
          {role && <input type="hidden" name="role" value={role} />}
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input name="q" defaultValue={q} placeholder="Search by name" className="input !h-8 !w-56 pl-8 text-[13px]" aria-label="Search by name" />
        </form>
      </div>
      <section className="panel overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Phone</th><th>Joined</th><th>Role</th></tr></thead>
          <tbody>
            {(people ?? []).map((p: any) => (
              <tr key={p.id}>
                <td><span className="flex items-center gap-2.5"><Avatar name={p.full_name} size={26} /><span className="font-medium text-ink">{p.full_name || "No name yet"}</span>{p.id === profile.id && <Badge dot={false}>You</Badge>}</span></td>
                <td className="num text-[12.5px]">{p.phone ?? <span className="text-faint">None</span>}</td>
                <td className="num text-[12.5px]">{fmtDate(p.created_at)}</td>
                <td>
                  {admin && p.id !== profile.id ? (
                    <form action={setRole} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={p.id} />
                      <select name="role" defaultValue={p.role} className="input !h-8 !w-auto text-[12.5px]" aria-label={`Role for ${p.full_name}`}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
                      <button className="btn-secondary btn-sm">Save</button>
                    </form>
                  ) : <span className="text-ink-2">{ROLE_LABEL[p.role as Role]}</span>}
                </td>
              </tr>
            ))}
            {(people ?? []).length === 0 && <tr><td colSpan={4} className="py-10 text-center text-muted">No one matches.</td></tr>}
          </tbody>
        </table>
      </section>
    </Shell>
  );
}
