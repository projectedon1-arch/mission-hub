import { redirect } from "next/navigation";
import { z } from "zod";
import { AuthFrame } from "@/components/AuthFrame";
import { Field, Notice } from "@/components/ui";
import { ageFrom, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Welcome" };
const enc = encodeURIComponent;

const Schema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(["learner", "parent", "volunteer"]),
  date_of_birth: z.string().optional(),
});

async function complete(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile({ allowNotOnboarded: true });
  const p = Schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/onboarding?error=${enc(p.error.issues[0].message)}`);
  const { full_name, phone, role, date_of_birth } = p.data;

  if (role === "learner") {
    if (!date_of_birth) redirect(`/onboarding?error=${enc("Enter your date of birth.")}`);
    if (ageFrom(date_of_birth) < 18)
      redirect(`/onboarding?error=${enc("Participants under 18 are signed up by a parent or guardian. Ask them to create an account and add you.")}`);
    const { data: existing } = await supabase.from("participants").select("id").eq("account_id", profile.id).eq("is_self", true).maybeSingle();
    if (!existing) {
      const { error } = await supabase.from("participants").insert({ account_id: profile.id, full_name, date_of_birth, is_self: true });
      if (error) redirect(`/onboarding?error=${enc(error.message)}`);
    }
  }
  const { error } = await supabase.from("profiles").update({ full_name, phone: phone || null, role, onboarded: true }).eq("id", profile.id);
  if (error) redirect(`/onboarding?error=${enc(error.message)}`);
  redirect(role === "parent" ? "/family" : role === "volunteer" ? "/volunteer" : "/programs");
}

export default async function Onboarding({ searchParams }: { searchParams: SP }) {
  const { profile } = await requireProfile({ allowNotOnboarded: true });
  if (profile.onboarded) redirect("/dashboard");
  const { error } = await msg(searchParams);
  const roles: [string, string, string][] = [
    ["parent", "Parent or guardian", "Add your children aged 10 to 17, give consent and request places."],
    ["learner", "Participant, 18 to 25", "Request places in programs for yourself."],
    ["volunteer", "Volunteer or mentor", "Apply to serve. Screening comes before any contact with young people."],
  ];
  return (
    <AuthFrame title="Set up your account" lede="Two quick details so we can show you the right things.">
      <Notice error={error} />
      <form action={complete} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="full_name"><input className="input" id="full_name" name="full_name" defaultValue={profile.full_name} required /></Field>
          <Field label="Phone (optional)" htmlFor="phone"><input className="input" id="phone" name="phone" type="tel" autoComplete="tel" /></Field>
        </div>
        <fieldset>
          <legend className="label">I am joining as</legend>
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {roles.map(([v, t, d], i) => (
              <label key={v} className="flex cursor-pointer items-start gap-3 border-b border-line p-4 last:border-b-0 has-[:checked]:bg-claret-wash/60">
                <input type="radio" name="role" value={v} defaultChecked={i === 0} className="mt-1 accent-[#7D1F2E]" />
                <span><span className="block text-[13.5px] font-medium text-ink">{t}</span><span className="mt-0.5 block text-[12.5px] text-muted">{d}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Your date of birth" htmlFor="dob" hint="Needed only if you are joining as a participant.">
          <input className="input" id="dob" name="date_of_birth" type="date" />
        </Field>
        <button className="btn-primary w-full">Continue</button>
      </form>
    </AuthFrame>
  );
}
