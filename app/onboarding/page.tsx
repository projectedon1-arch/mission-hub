import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { Wizard } from "@/components/Wizard";
import { Avatar, Badge, Field, Notice } from "@/components/ui";
import { ageFrom, isInstructor, requireProfile } from "@/lib/auth";
import { PATHS, isSelfPath } from "@/lib/paths";
import { msg, type SP } from "@/lib/site";
import { ROLES } from "@/lib/volunteer";
import { addChild, applyVolunteer, choosePath, choosePrograms, saveAbout } from "./actions";

export const metadata = { title: "Set up your account" };

const STEPS = {
  parent: ["About you", "Your child", "Programs"],
  learner: ["About you", "Programs"],
  volunteer: ["About you", "Your application"],
  team: ["About you"],
};

export default async function Onboarding({ searchParams }: { searchParams: SP }) {
  const { supabase, profile, user } = await requireProfile({ allowNotOnboarded: true });
  if (profile.onboarded) redirect("/dashboard");
  const { ok, error } = await msg(searchParams);
  const sp = await searchParams;
  const requested = user.user_metadata?.requested_role as string | undefined;

  // Which journey is this person on?
  const path: keyof typeof STEPS | "choose" | "no-invite" = isInstructor(profile.role)
    ? "team"
    : requested === "team"
      ? "no-invite"
      : isSelfPath(requested)
        ? requested
        : "choose";

  if (path === "choose" || path === "no-invite") {
    return (
      <Wizard steps={[]} current={0} title={path === "no-invite" ? "We couldn't find your invite" : "Who is joining?"}
        lede={path === "no-invite" ? `There's no team invite for ${user.email}. Ask the person who invited you to check the email address, or choose another way to join.` : "Choose the option that fits, and we'll take you through the right steps."}>
        <ul className="overflow-hidden rounded-lg border border-line bg-surface">
          {PATHS.filter((p) => p.key !== "youth").map((p) => (
            <li key={p.key} className="border-b border-line last:border-b-0">
              <form action={choosePath}>
                <input type="hidden" name="as" value={p.key} />
                <button className="group flex w-full items-center gap-3.5 px-4 py-4 text-left hover:bg-[#FBFBF9]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-paper text-ink-2"><p.icon size={17} strokeWidth={1.75} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium text-ink">{p.title}</span><span className="mt-0.5 block text-[12.5px] text-muted">{p.detail}</span></span>
                  <ArrowRight size={16} className="text-faint group-hover:text-ink" />
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Wizard>
    );
  }

  const steps = STEPS[path];
  const step = Math.min(Math.max(0, Number(sp.step) || 0), steps.length - 1);

  /* ---------- Step 1: about you ---------- */
  if (step === 0) {
    const titles = { parent: "Tell us about you", learner: "Tell us about you", volunteer: "Tell us about you", team: "Welcome to the team" };
    const ledes = {
      parent: "You'll be the contact for your child, and you approve everything they sign up for.",
      learner: "We'll use this to confirm your place and keep you updated.",
      volunteer: "Thank you for offering to serve. This takes about five minutes.",
      team: "A few details for our records, then you're in.",
    };
    const { data: me } = path === "learner" ? await supabase.from("participants").select("date_of_birth").eq("account_id", user.id).eq("is_self", true).maybeSingle() : { data: null };
    return (
      <Wizard steps={steps} current={0} title={titles[path]} lede={ledes[path]}>
        <Notice ok={ok} error={error} />
        <form action={saveAbout} className="panel panel-body space-y-4">
          <input type="hidden" name="path" value={path} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fn"><input className="input" id="fn" name="full_name" defaultValue={profile.full_name} autoComplete="name" required /></Field>
            <Field label="Phone" htmlFor="ph" hint="So our team can welcome you."><input className="input" id="ph" name="phone" type="tel" defaultValue={profile.phone ?? ""} autoComplete="tel" required /></Field>
          </div>
          {path === "learner" && (
            <Field label="Date of birth" htmlFor="dob" hint="Programs are for ages 18 to 25 on this path."><input className="input" id="dob" name="date_of_birth" type="date" defaultValue={(me as any)?.date_of_birth ?? ""} required /></Field>
          )}
          {path === "team" && (
            <>
              <Field label="Emergency contact" htmlFor="ec" hint="Name and phone number."><input className="input" id="ec" name="emergency_contact" required /></Field>
              <label className="flex items-start gap-2.5 rounded-lg border border-line bg-paper p-3.5 text-[13px] text-ink-2">
                <input type="checkbox" name="conduct" required className="mt-0.5 accent-[#7D1F2E]" />
                <span>I have read and will follow the <a className="underline underline-offset-2" href="https://anointedmission.ca/safeguarding/">safeguarding policy and code of conduct</a>, including the two-adult rule and safe communication with young people.</span>
              </label>
            </>
          )}
          <div className="flex justify-end border-t border-line pt-4"><button className="btn-primary">{path === "team" ? "Finish" : "Continue"} <ArrowRight size={15} /></button></div>
        </form>
      </Wizard>
    );
  }

  /* ---------- Parent step 2: children ---------- */
  if (path === "parent" && step === 1) {
    const { data: kids } = await supabase.from("participants").select("id, full_name, date_of_birth").eq("account_id", user.id).eq("is_self", false).order("created_at");
    const has = (kids ?? []).length > 0;
    return (
      <Wizard steps={steps} current={1} title={has ? "Your children" : "Add your child"} lede="Add each child aged 10 to 17. You give consent once for each child and can withdraw it at any time.">
        <Notice ok={ok} error={error} />
        {has && (
          <ul className="mb-6 overflow-hidden rounded-[10px] border border-line bg-surface">
            {(kids as any[]).map((k) => (
              <li key={k.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <Avatar name={k.full_name} /><span className="flex-1 text-[13.5px] font-medium text-ink">{k.full_name}</span>
                <span className="num text-[12px] text-muted">Age {ageFrom(k.date_of_birth)}</span><Badge tone="ok">Consent given</Badge>
              </li>
            ))}
          </ul>
        )}
        <details open={!has} className="panel">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-[13.5px] font-medium text-ink [&::-webkit-details-marker]:hidden"><Plus size={15} /> {has ? "Add another child" : "Child's details"}</summary>
          <form action={addChild} className="space-y-4 border-t border-line p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Child's full name" htmlFor="cn"><input className="input" id="cn" name="full_name" required /></Field>
              <Field label="Date of birth" htmlFor="cd"><input className="input" id="cd" name="date_of_birth" type="date" required /></Field>
              <Field label="Your relationship" htmlFor="cr"><input className="input" id="cr" name="relationship" placeholder="Mother, father, guardian" required /></Field>
              <Field label="Emergency contact" htmlFor="ce" hint="Name and phone number."><input className="input" id="ce" name="emergency_contact" required /></Field>
            </div>
            <Field label="Anything that would help your child take part?" htmlFor="cs" hint="Optional. Only the program team sees this."><textarea className="input" id="cs" name="support_needs" rows={2} /></Field>
            <div className="rounded-lg border border-line bg-paper p-4 text-[12.5px] text-ink-2">
              <p className="text-[13px] font-medium text-ink">Parent or guardian consent</p>
              <p className="mt-1.5">I am this child's parent or legal guardian. I agree to my child taking part in the programs I request, led by screened adults with two adults present. I understand faith is offered and never forced, and that I can withdraw consent at any time. I have read the <a className="underline underline-offset-2" href="https://anointedmission.ca/safeguarding/">safeguarding policy</a> and <a className="underline underline-offset-2" href="https://anointedmission.ca/privacy/">privacy policy</a>.</p>
              <div className="mt-3 space-y-2 border-t border-line pt-3 text-[13px]">
                <label className="flex items-start gap-2.5"><input type="checkbox" name="consent" required className="mt-0.5 accent-[#7D1F2E]" /> I give consent.</label>
                <label className="flex items-start gap-2.5"><input type="checkbox" name="photo_consent" className="mt-0.5 accent-[#7D1F2E]" /> Photos or video of my child may be used in Anointed Mission materials. (Optional)</label>
              </div>
            </div>
            <button className="btn-secondary">Save child</button>
          </form>
        </details>
        <div className="mt-6 flex items-center justify-between">
          <Link href="/onboarding?step=0" className="text-[13px] text-muted hover:text-ink">Back</Link>
          {has ? <Link href="/onboarding?step=2" className="btn-primary">Continue to programs <ArrowRight size={15} /></Link> : <span className="text-[12.5px] text-muted">Add a child to continue</span>}
        </div>
      </Wizard>
    );
  }

  /* ---------- Programs (parent step 3, learner step 2) ---------- */
  if ((path === "parent" && step === 2) || (path === "learner" && step === 1)) {
    const [{ data: people }, { data: programs }] = await Promise.all([
      supabase.from("participants").select("id, full_name, date_of_birth, is_self").eq("account_id", user.id).eq("is_self", path === "learner").order("created_at"),
      supabase.from("programs").select("id, title, summary, age_min, age_max, cohorts(id, name, schedule_note, location, open_for_requests, age_min, age_max)").eq("active", true).order("sort"),
    ]);
    if ((people ?? []).length === 0) redirect(`/onboarding?step=${path === "parent" ? 1 : 0}`);
    return (
      <Wizard steps={steps} current={step} title="Choose programs" lede="Tick a group to request a place, or mark a program you're interested in if no group is open yet. Our team confirms every request and will call to welcome you.">
        <Notice error={error} />
        <form action={choosePrograms} className="space-y-6">
          <input type="hidden" name="step" value={step} />
          {(people as any[]).map((pp) => {
            const age = ageFrom(pp.date_of_birth);
            const fits = (programs as any[] ?? []).filter((p) => age >= p.age_min && age <= p.age_max);
            return (
              <section key={pp.id} className="panel">
                <div className="panel-head"><h2 className="panel-title">{path === "learner" ? "Programs for you" : `For ${pp.full_name}`}</h2><span className="num text-[12px] text-muted">Age {age}</span></div>
                <ul>
                  {fits.map((p) => {
                    const open = (p.cohorts ?? []).filter((c: any) => c.open_for_requests && age >= (c.age_min ?? 0) && age <= (c.age_max ?? 99));
                    return (
                      <li key={p.id} className="border-b border-line px-5 py-3.5 last:border-b-0">
                        <p className="text-[13.5px] font-medium text-ink">{p.title}</p>
                        <p className="mt-0.5 text-[12.5px] text-muted">{p.summary}</p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {open.map((c: any) => (
                            <label key={c.id} className="flex items-center gap-2 rounded-md border border-line-2 bg-surface px-3 py-2 text-[12.5px] has-[:checked]:border-claret has-[:checked]:bg-claret-wash/50">
                              <input type="checkbox" name="req" value={`${pp.id}:${c.id}`} className="accent-[#7D1F2E]" />
                              <span><span className="font-medium text-ink">{c.name}</span>{c.schedule_note && <span className="text-muted"> · {c.schedule_note}</span>}{c.location && <span className="text-muted"> · {c.location}</span>}</span>
                            </label>
                          ))}
                          {open.length === 0 && (
                            <label className="flex items-center gap-2 rounded-md border border-dashed border-line-2 px-3 py-2 text-[12.5px] text-ink-2 has-[:checked]:border-claret has-[:checked]:bg-claret-wash/50">
                              <input type="checkbox" name="int" value={`${pp.id}:${p.id}`} className="accent-[#7D1F2E]" /> Interested. Let me know when a group opens.
                            </label>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <div className="flex items-center justify-between">
            <Link href={`/onboarding?step=${step - 1}`} className="text-[13px] text-muted hover:text-ink">Back</Link>
            <button className="btn-primary">Send requests and finish <ArrowRight size={15} /></button>
          </div>
        </form>
      </Wizard>
    );
  }

  /* ---------- Volunteer step 2: application ---------- */
  return (
    <Wizard steps={steps} current={1} title="Your application" lede="Every adult who serves with young people is referenced, checked and trained first. Your references should not be family members.">
      <Notice error={error} />
      <form action={applyVolunteer} className="panel panel-body space-y-5">
        <fieldset>
          <legend className="label">How would you like to serve?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLES.map((r) => (
              <label key={r} className="flex items-center gap-2.5 rounded-md border border-line-2 bg-surface px-3 py-2.5 text-[13px] has-[:checked]:border-claret has-[:checked]:bg-claret-wash/50">
                <input type="checkbox" name="roles" value={r} className="accent-[#7D1F2E]" /> {r}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="When are you available?" htmlFor="av"><input className="input" id="av" name="availability" placeholder="For example: Saturday mornings, one weekday evening" required /></Field>
        <Field label="Why do you want to serve?" htmlFor="mo"><textarea className="input" id="mo" name="motivation" rows={3} required /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Reference 1" htmlFor="r1" hint="Name, relationship, phone or email."><input className="input" id="r1" name="reference_1" required /></Field>
          <Field label="Reference 2" htmlFor="r2" hint="Not a family member."><input className="input" id="r2" name="reference_2" required /></Field>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-4">
          <Link href="/onboarding?step=0" className="text-[13px] text-muted hover:text-ink">Back</Link>
          <button className="btn-primary">Submit application <ArrowRight size={15} /></button>
        </div>
      </form>
    </Wizard>
  );
}
