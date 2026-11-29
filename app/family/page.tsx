import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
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
    .select("id, full_name, date_of_birth, is_self, support_needs, consents(id, photo_consent, revoked_at, created_at)")
    .eq("account_id", profile.id).order("created_at");

  if (profile.role === "learner") {
    const me = people?.find((p) => p.is_self);
    return (
      <Shell profile={profile}>
        <PageHead eyebrow="My details" title={<>About <em>you.</em></>} />
        <Notice ok={ok} error={error} />
        <form action={saveSelf} className="card max-w-xl space-y-4">
          <p className="text-sm"><b>{me?.full_name}</b> · born {me?.date_of_birth}</p>
          <div><label className="label" htmlFor="sn">Anything that would help you take part? (optional)</label><textarea className="input" id="sn" name="support_needs" rows={3} defaultValue={me?.support_needs ?? ""} /></div>
          <button className="btn-gold">Save</button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="My family" title={<>Your <em>children.</em></>} lede="Add each child aged 10 to 17 and give consent once. You stay in control: you request every sign-up, and you can withdraw consent at any time." />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-2">
          {(people ?? []).filter((p) => !p.is_self).map((c: any) => {
            const active = (c.consents ?? []).find((x: any) => !x.revoked_at);
            return (
              <div key={c.id} className="card">
                <h3 className="text-lg font-semibold">{c.full_name}</h3>
                <p className="text-sm text-muted">Age {ageFrom(c.date_of_birth)}</p>
                {active ? (
                  <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                    <span className="pill bg-[#E3EEDF] text-olive">Consent given</span>
                    <form action={revoke}><input type="hidden" name="consent_id" value={active.id} /><button className="text-xs underline">Withdraw consent</button></form>
                  </div>
                ) : <p className="mt-3 text-sm text-red-800">Consent withdrawn. Contact us to restore it.</p>}
              </div>
            );
          })}
          {(people ?? []).filter((p) => !p.is_self).length === 0 && <p className="text-muted">No children added yet.</p>}
        </section>

        <form action={addChild} className="card space-y-4 lg:col-span-3">
          <h2 className="text-2xl">Add a child</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="fn">Child's full name</label><input className="input" id="fn" name="full_name" required /></div>
            <div><label className="label" htmlFor="dob">Date of birth</label><input className="input" id="dob" name="date_of_birth" type="date" required /></div>
            <div><label className="label" htmlFor="rel">Your relationship</label><input className="input" id="rel" name="relationship" placeholder="Mother, father, guardian" required /></div>
            <div><label className="label" htmlFor="ec">Emergency contact (name and phone)</label><input className="input" id="ec" name="emergency_contact" required /></div>
          </div>
          <div><label className="label" htmlFor="sn">Anything that would help your child take part? (optional)</label><textarea className="input" id="sn" name="support_needs" rows={3} /></div>
          <div className="rounded-xl bg-paper p-4 text-sm">
            <p className="font-semibold">Parent or guardian consent</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              <li>I am this child's parent or legal guardian.</li>
              <li>I agree to my child taking part in the programs I request, led by screened adults under the two-adult rule.</li>
              <li>I understand faith is offered and never forced, and I can withdraw consent at any time.</li>
              <li>I have read the <a className="underline" href="https://anointedmission.ca/safeguarding/">safeguarding policy</a> and <a className="underline" href="https://anointedmission.ca/privacy/">privacy policy</a>.</li>
            </ul>
            <label className="mt-3 flex items-start gap-2"><input type="checkbox" name="consent" required className="mt-1" /> I give consent.</label>
            <label className="mt-2 flex items-start gap-2"><input type="checkbox" name="photo_consent" className="mt-1" /> Photos or video of my child may be used in Anointed Mission materials (optional).</label>
          </div>
          <button className="btn-gold">Add child and give consent</button>
        </form>
      </div>
    </Shell>
  );
}
