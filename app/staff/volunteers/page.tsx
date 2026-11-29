import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { STAGES } from "@/lib/volunteer";

export const metadata = { title: "Volunteers" };
const enc = encodeURIComponent;
const ALL = [...STAGES.map((s) => s.key), "declined", "withdrawn"] as string[];

async function update(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  const id = String(fd.get("id")); const stage = String(fd.get("stage"));
  if (!ALL.includes(stage)) redirect("/staff/volunteers");
  const { error } = await supabase.from("volunteer_applications").update({
    stage,
    references_checked: fd.get("references_checked") === "on",
    vsc_cleared: fd.get("vsc_cleared") === "on",
    vsc_date: String(fd.get("vsc_date") || "") || null,
    training_completed: fd.get("training_completed") === "on",
    introductory_ends_on: String(fd.get("introductory_ends_on") || "") || null,
    staff_notes: String(fd.get("staff_notes") || "") || null,
  }).eq("id", id);
  if (error) redirect(`/staff/volunteers?error=${enc(error.message)}`);
  revalidatePath("/staff/volunteers");
  redirect(`/staff/volunteers?ok=${enc("Saved.")}`);
}

export default async function Volunteers({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const { data } = await supabase.from("volunteer_applications").select("*, profiles(full_name, phone)").order("created_at");

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Staff" title={<>Volunteer <em>screening.</em></>} lede="A volunteer can only be marked as serving once references, the Vulnerable Sector Check and training are complete. The database enforces this." />
      <Notice ok={ok} error={error} />
      <div className="space-y-4">
        {(data ?? []).map((a: any) => (
          <form key={a.id} action={update} className="card grid gap-4 lg:grid-cols-3">
            <input type="hidden" name="id" value={a.id} />
            <div>
              <h3 className="text-lg font-semibold">{a.profiles?.full_name}</h3>
              <p className="text-xs text-muted">{a.profiles?.phone} · applied {a.created_at.slice(0, 10)}</p>
              <p className="mt-2 text-sm">{a.roles.join(", ")}</p>
              <p className="mt-2 text-sm text-muted">{a.availability}</p>
              <details className="mt-2 text-sm"><summary className="cursor-pointer underline">Motivation and references</summary><p className="mt-2">{a.motivation}</p><p className="mt-2">1. {a.reference_1}</p><p>2. {a.reference_2}</p></details>
            </div>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="references_checked" defaultChecked={a.references_checked} /> References checked</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="vsc_cleared" defaultChecked={a.vsc_cleared} /> Vulnerable Sector Check cleared</label>
              <label className="block">VSC date<input type="date" name="vsc_date" defaultValue={a.vsc_date ?? ""} className="input mt-1 !py-1.5" /></label>
              <label className="flex items-center gap-2"><input type="checkbox" name="training_completed" defaultChecked={a.training_completed} /> Safeguarding training complete</label>
              <label className="block">Introductory period ends<input type="date" name="introductory_ends_on" defaultValue={a.introductory_ends_on ?? ""} className="input mt-1 !py-1.5" /></label>
            </div>
            <div className="space-y-2">
              <label className="label" htmlFor={`st-${a.id}`}>Stage</label>
              <select id={`st-${a.id}`} name="stage" defaultValue={a.stage} className="input">{ALL.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select>
              <textarea name="staff_notes" rows={3} defaultValue={a.staff_notes ?? ""} placeholder="Staff notes (private)" className="input" />
              <button className="btn-gold">Save</button>
            </div>
          </form>
        ))}
        {(data ?? []).length === 0 && <p className="text-muted">No applications yet.</p>}
      </div>
    </Shell>
  );
}
