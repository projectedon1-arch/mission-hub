import { redirect } from "next/navigation";
import { z } from "zod";
import { AuthFrame } from "@/components/Shell";
import { Notice } from "@/components/Notice";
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
  return (
    <AuthFrame title="Welcome to Mission Hub" lede="Tell us a little about you so we can show you the right things.">
      <Notice error={error} />
      <form action={complete} className="space-y-5">
        <div><label className="label" htmlFor="full_name">Full name</label><input className="input" id="full_name" name="full_name" defaultValue={profile.full_name} required /></div>
        <div><label className="label" htmlFor="phone">Phone (optional)</label><input className="input" id="phone" name="phone" type="tel" autoComplete="tel" /></div>
        <fieldset>
          <legend className="label">I am joining as</legend>
          <div className="space-y-2">
            {[
              ["parent", "A parent or guardian", "Sign up your children aged 10 to 17 and give consent."],
              ["learner", "A participant aged 18 to 25", "Sign yourself up for programs."],
              ["volunteer", "A volunteer or mentor", "Apply to serve. Screening comes first."],
            ].map(([v, t, d], i) => (
              <label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-gold has-[:checked]:bg-gold-light/40">
                <input type="radio" name="role" value={v} defaultChecked={i === 0} className="mt-1" />
                <span><span className="block font-semibold">{t}</span><span className="text-sm text-muted">{d}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="dob">Date of birth (participants only)</label>
          <input className="input" id="dob" name="date_of_birth" type="date" />
        </div>
        <button className="btn-gold w-full">Continue</button>
      </form>
    </AuthFrame>
  );
}
