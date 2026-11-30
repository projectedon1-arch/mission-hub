import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Shell } from "@/components/Shell";
import { Avatar, Badge, Empty, Field, KeyValue, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { ShieldCheck, Users } from "lucide-react";
import { ageFrom, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Family" };
const enc = encodeURIComponent;

const Child = z.object({
  full_name: z.string().trim().min(2, "Enter the child's full name").max(120),
  date_of_birth: z.string().min(8, "Enter a date of birth"),
  support_needs: z.string().max(1000).optional(),
  relationship: z.string().trim().min(2, "Enter your relationship to the child").max(60),
  emergency_contact: z.string().trim().min(5, "Enter an emergency contact name and phone").max(200),
  photo_consent: z.string().optional(),
  consent: z.literal("on", { errorMap: () => ({ message: "Please confirm consent to continue" }) }),
});

async function addChild(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: ["parent", "staff", "admin"] });
  const p = Child.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/family?error=${enc(p.error.issues[0].message)}`);
  const d = p.data;
  const age = ageFrom(d.date_of_birth);
  if (age < 10 || age > 17) redirect(`/family?error=${enc("Children added here must be aged 10 to 17. Participants 18 and over create their own account.")}`);
  const { data: child, error } = await supabase
    .from("participants")
    .insert({ account_id: profile.id, full_name: d.full_name, date_of_birth: d.date_of_birth, support_needs: d.support_needs || null })
    .select("id").single();
  if (error || !child) redirect(`/family?error=${enc(error?.message ?? "Could not save")}`);
  const { error: cErr } = await supabase.from("consents").insert({
    participant_id: child.id, guardian_id: profile.id, guardian_name: profile.full_name || "Guardian",
    relationship: d.relationship, emergency_contact: d.emergency_contact, photo_consent: d.photo_consent === "on",
  });
  if (cErr) redirect(`/family?error=${enc(cErr.message)}`);
  revalidatePath("/family");
  redirect(`/family?ok=${enc(`${d.full_name} has been added. You can now request a place in a program.`)}`);
}

async function saveSelf(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ roles: ["learner"] });
  const support_needs = String(fd.get("support_needs") || "").slice(0, 1000);
  await supabase.from("participants").update({ support_needs: support_needs || null }).eq("account_id", profile.id).eq("is_self", true);
  revalidatePath("/family");
  redirect(`/family?ok=${enc("Saved.")}`);
}

async function revoke(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["parent"] });
  const id = String(fd.get("consent_id"));
  await supabase.from("consents").update({ revoked_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/family");
  redirect(`/family?ok=${enc("Consent withdrawn. We will contact you about any current sign-ups.")}`);
}

export default async function Family({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { ok, error } = await msg(searchParams);
  const { data: people } = await supabase
    .from("participants")
    .select("id, full_name, date_of_birth, is_self, support_needs, consents(id, photo_consent, relationship, emergency_contact, consent_version, revoked_at, created_at)")
    .eq("account_id", profile.id).order("created_at");

  if (profile.role === "learner") {
    const me = (people ?? []).find((p: any) => p.is_self) as any;
    return (
      <Shell profile={profile}>
        <PageHeader kicker="Mine" title="My details" description="What we hold about you as a participant." />
        <Notice ok={ok} error={error} />
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Participant record">
            <KeyValue items={[["Name", me?.full_name ?? "Not set"], ["Date of birth", me ? <span className="num">{fmtDate(me.date_of_birth)}</span> : "Not set"], ["Age", me ? <span className="num">{ageFrom(me.date_of_birth)}</span> : "Not set"]]} />
          </Panel>
          <Panel title="Support">
            <form action={saveSelf} className="space-y-3">
              <Field label="Anything that would help you take part?" htmlFor="sn" hint="Optional. Only the program team sees this.">
                <textarea className="input" id="sn" name="support_needs" rows={4} defaultValue={me?.support_needs ?? ""} />
              </Field>
              <button className="btn-primary">Save</button>
            </form>
          </Panel>
        </div>
      </Shell>
    );
  }

  const kids = (people ?? []).filter((p: any) => !p.is_self) as any[];
  return (
    <Shell profile={profile}>
      <PageHeader kicker="Mine" title="Family and consent" description="Add each child aged 10 to 17 and give consent once. You request every sign-up and can withdraw consent at any time." />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          {kids.length === 0 && <div className="panel"><Empty icon={Users} title="No children added yet">Use the form to add your first child.</Empty></div>}
          {kids.map((c) => {
            const active = (c.consents ?? []).find((x: any) => !x.revoked_at);
            return (
              <section key={c.id} className="panel">
                <div className="panel-head">
                  <div className="flex items-center gap-3"><Avatar name={c.full_name} size={32} /><div><p className="text-[14px] font-medium text-ink">{c.full_name}</p><p className="num text-[12px] text-muted">Age {ageFrom(c.date_of_birth)} · born {fmtDate(c.date_of_birth)}</p></div></div>
                  {active ? <Badge tone="ok">Consent on file</Badge> : <Badge tone="bad">Consent withdrawn</Badge>}
                </div>
                <div className="panel-body">
                  {active ? (
                    <>
                      <KeyValue items={[
                        ["Relationship", active.relationship],
                        ["Emergency contact", active.emergency_contact],
                        ["Photos and video", active.photo_consent ? "Allowed" : "Not allowed"],
                        ["Consent given", <span key="d" className="num">{fmtDate(active.created_at)} · version {active.consent_version}</span>],
                        ...(c.support_needs ? [["Support", c.support_needs] as [string, string]] : []),
                      ]} />
                      <form action={revoke} className="mt-4 border-t border-line pt-3"><input type="hidden" name="consent_id" value={active.id} /><button className="text-[12.5px] text-bad underline-offset-2 hover:underline">Withdraw consent</button></form>
                    </>
                  ) : (
                    <p className="text-[13px] text-muted">Consent was withdrawn. Email info@anointedmission.ca to restore it.</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <Panel title="Add a child">
          <form action={addChild} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Child's full name" htmlFor="fn"><input className="input" id="fn" name="full_name" required /></Field>
              <Field label="Date of birth" htmlFor="dob"><input className="input" id="dob" name="date_of_birth" type="date" required /></Field>
              <Field label="Your relationship" htmlFor="rel"><input className="input" id="rel" name="relationship" placeholder="Mother, father, guardian" required /></Field>
              <Field label="Emergency contact" htmlFor="ec" hint="Name and phone number."><input className="input" id="ec" name="emergency_contact" required /></Field>
            </div>
            <Field label="Anything that would help your child take part?" htmlFor="sn" hint="Optional. Only the program team sees this."><textarea className="input" id="sn" name="support_needs" rows={3} /></Field>
            <div className="rounded-lg border border-line bg-paper p-4">
              <p className="flex items-center gap-2 text-[13px] font-medium text-ink"><ShieldCheck size={15} /> Parent or guardian consent</p>
              <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-ink-2">
                <li>I am this child's parent or legal guardian.</li>
                <li>I agree to my child taking part in the programs I request, led by screened adults with two adults present.</li>
                <li>I understand faith is offered and never forced, and that I can withdraw consent at any time.</li>
                <li>I have read the <a className="underline underline-offset-2" href="https://anointedmission.ca/safeguarding/">safeguarding policy</a> and <a className="underline underline-offset-2" href="https://anointedmission.ca/privacy/">privacy policy</a>.</li>
              </ul>
              <div className="mt-3 space-y-2 border-t border-line pt-3 text-[13px]">
                <label className="flex items-start gap-2.5"><input type="checkbox" name="consent" required className="mt-0.5 accent-[#7D1F2E]" /> I give consent.</label>
                <label className="flex items-start gap-2.5 text-ink-2"><input type="checkbox" name="photo_consent" className="mt-0.5 accent-[#7D1F2E]" /> Photos or video of my child may be used in Anointed Mission materials. (Optional)</label>
              </div>
            </div>
            <button className="btn-primary">Add child and record consent</button>
          </form>
        </Panel>
      </div>
    </Shell>
  );
}
