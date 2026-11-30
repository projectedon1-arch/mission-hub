import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Shell } from "@/components/Shell";
import { StageTrack } from "@/components/StageTrack";
import { Badge, Field, KeyValue, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { STAGES } from "@/lib/volunteer";

export const metadata = { title: "Volunteer" };
const enc = encodeURIComponent;
const ALL = [...STAGES.map((s) => s.key), "declined", "withdrawn"] as string[];

async function update(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  const id = String(fd.get("id"));
  const stage = String(fd.get("stage"));
  if (!ALL.includes(stage)) redirect(`/staff/volunteers/${id}`);
  const { error } = await supabase.from("volunteer_applications").update({
    stage,
    references_checked: fd.get("references_checked") === "on",
    vsc_cleared: fd.get("vsc_cleared") === "on",
    vsc_date: String(fd.get("vsc_date") || "") || null,
    training_completed: fd.get("training_completed") === "on",
    introductory_ends_on: String(fd.get("introductory_ends_on") || "") || null,
    staff_notes: String(fd.get("staff_notes") || "") || null,
  }).eq("id", id);
  if (error) redirect(`/staff/volunteers/${id}?error=${enc(error.message)}`);
  revalidatePath("/", "layout");
  redirect(`/staff/volunteers/${id}?ok=${enc("Saved.")}`);
}

export default async function VolunteerRecord({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const { data } = await supabase.from("volunteer_applications").select("*, profiles(full_name, phone)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as any;
  const idx = STAGES.findIndex((s) => s.key === a.stage);

  return (
    <Shell profile={profile}>
      <PageHeader crumbs={[{ href: "/staff/volunteers", label: "Screening" }]} title={a.profiles?.full_name ?? "Volunteer"} description={`${a.position ? "Team member" : "Applied"} ${fmtDate(a.created_at)} · ${a.position ?? a.roles.join(", ")}`} />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Progress">{idx >= 0 ? <StageTrack index={idx} /> : <p className="text-[13px] text-muted">This application is {a.stage}.</p>}</Panel>
          <Panel title="Application">
            <KeyValue items={([
              ["Position", a.position],
              ["Phone", a.profiles?.phone ?? "Not given"],
              ["Lives in", a.location],
              ["Best contact", a.contact_pref],
              ["Availability", a.availability],
              ["Skills and experience", a.skills],
              ["Why they want to serve", a.motivation],
              ["Worked with youth", a.youth_experience == null ? null : a.youth_experience ? `Yes${a.youth_detail ? `: ${a.youth_detail}` : ""}` : "No"],
              ["Safeguarding answer", a.scenario],
              ["Faith", a.faith_fit ? `${a.faith_fit}${a.church ? ` · ${a.church}` : ""}` : null],
              ["Reference 1", a.reference_1],
              ["Reference 2", a.reference_2],
              ["Criminal record", a.record_disclosed == null ? null : a.record_disclosed ? <Badge key="r" tone="warn">Disclosed: talk in confidence</Badge> : "None declared"],
              ["Support needs", a.access_needs],
              ["Heard about us", a.heard],
              ["Signed", a.signature ? `${a.signature}, ${fmtDate(a.declared_at)}` : null],
            ] as [string, React.ReactNode][]).filter(([, v]) => v != null && v !== "")} />
          </Panel>
        </div>
        <Panel title="Screening record">
          <form action={update} className="space-y-4">
            <input type="hidden" name="id" value={a.id} />
            <div className="divide-y divide-line rounded-lg border border-line">
              {[["references_checked", "References checked", a.references_checked], ["vsc_cleared", "Vulnerable Sector Check cleared", a.vsc_cleared], ["training_completed", "Safeguarding training complete", a.training_completed]].map(([n, l, v]) => (
                <label key={n as string} className="flex items-center justify-between gap-3 px-3.5 py-3 text-[13px]">
                  <span className="text-ink">{l as string}</span>
                  <input type="checkbox" name={n as string} defaultChecked={v as boolean} className="h-4 w-4 accent-[#2D6A4F]" />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="VSC date" htmlFor="vd"><input id="vd" type="date" name="vsc_date" defaultValue={a.vsc_date ?? ""} className="input" /></Field>
              <Field label="Introductory period ends" htmlFor="ie"><input id="ie" type="date" name="introductory_ends_on" defaultValue={a.introductory_ends_on ?? ""} className="input" /></Field>
            </div>
            <Field label="Stage" htmlFor="st">
              <select id="st" name="stage" defaultValue={a.stage} className="input">{ALL.map((s) => <option key={s} value={s}>{STAGES.find((x) => x.key === s)?.label ?? s[0].toUpperCase() + s.slice(1)}</option>)}</select>
            </Field>
            <Field label="Staff notes" htmlFor="sn" hint="Private to staff."><textarea id="sn" name="staff_notes" rows={4} defaultValue={a.staff_notes ?? ""} className="input" /></Field>
            <button className="btn-primary">Save record</button>
          </form>
        </Panel>
      </div>
    </Shell>
  );
}
