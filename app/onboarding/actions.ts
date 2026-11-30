"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ageFrom, isStaff, isInstructor, requireProfile } from "@/lib/auth";
import { ROLES } from "@/lib/volunteer";

const enc = encodeURIComponent;
function fail(step: number, m: string): never {
  redirect(`/onboarding?step=${step}&error=${enc(m)}`);
}
const Name = z.string().trim().min(2, "Enter your full name").max(120);
const Phone = z.string().trim().min(7, "Enter a phone number we can reach you on").max(30);

/** Switch path (used when someone arrives without one, e.g. from an older link). */
export async function choosePath(fd: FormData) {
  const { supabase } = await requireProfile({ allowNotOnboarded: true });
  const as = String(fd.get("as"));
  if (!["parent", "learner", "volunteer"].includes(as)) redirect("/onboarding");
  await supabase.auth.updateUser({ data: { requested_role: as } });
  redirect("/onboarding?step=0");
}

/** Step 1 for everyone: about you. */
export async function saveAbout(fd: FormData) {
  const { supabase, profile, user } = await requireProfile({ allowNotOnboarded: true });
  const path = String(fd.get("path"));
  const name = Name.safeParse(fd.get("full_name"));
  const phone = Phone.safeParse(fd.get("phone"));
  if (!name.success) fail(0, name.error!.issues[0].message);
  if (!phone.success) fail(0, phone.error!.issues[0].message);

  const update: Record<string, unknown> = { full_name: name.data, phone: phone.data };
  if (path === "team") {
    if (!isInstructor(profile.role)) redirect("/onboarding");
    const ec = String(fd.get("emergency_contact") || "").trim();
    if (ec.length < 5) fail(0, "Add an emergency contact name and phone number.");
    if (fd.get("conduct") !== "on") fail(0, "Please confirm the code of conduct.");
    update.emergency_contact = ec;
    update.conduct_agreed_at = new Date().toISOString();
  } else if (["parent", "learner", "volunteer"].includes(path)) {
    if (isStaff(profile.role) || profile.role === "instructor") redirect("/onboarding");
    update.role = path;
  }
  if (path === "learner") {
    const dob = String(fd.get("date_of_birth") || "");
    if (!dob) fail(0, "Enter your date of birth.");
    const age = ageFrom(dob);
    if (age < 18) fail(0, "Participants under 18 are signed up by a parent or guardian. Ask them to create an account and add you.");
    if (age > 25) fail(0, "Our programs are for ages 10 to 25. You're welcome to join as a volunteer or mentor instead.");
    const { data: me } = await supabase.from("participants").select("id").eq("account_id", user.id).eq("is_self", true).maybeSingle();
    if (me) await supabase.from("participants").update({ date_of_birth: dob, full_name: name.data }).eq("id", me.id);
    else {
      const { error } = await supabase.from("participants").insert({ account_id: user.id, full_name: name.data, date_of_birth: dob, is_self: true });
      if (error) fail(0, error.message);
    }
  }
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) fail(0, error.message);
  if (path === "team") return finish();
  redirect("/onboarding?step=1");
}

/** Parent, step 2: add a child with consent. */
const Child = z.object({
  full_name: z.string().trim().min(2, "Enter your child's full name").max(120),
  date_of_birth: z.string().min(8, "Enter your child's date of birth"),
  relationship: z.string().trim().min(2, "Enter your relationship to the child").max(60),
  emergency_contact: z.string().trim().min(5, "Enter an emergency contact name and phone").max(200),
  support_needs: z.string().max(1000).optional(),
  photo_consent: z.string().optional(),
  consent: z.literal("on", { errorMap: () => ({ message: "Please give consent to continue" }) }),
});
export async function addChild(fd: FormData) {
  const { supabase, profile, user } = await requireProfile({ allowNotOnboarded: true });
  const p = Child.safeParse(Object.fromEntries(fd));
  if (!p.success) fail(1, p.error.issues[0].message);
  const d = p.data!;
  const age = ageFrom(d.date_of_birth);
  if (age < 10 || age > 17) fail(1, "Children added here must be aged 10 to 17. Young adults 18 to 25 create their own account.");
  const { data: child, error } = await supabase
    .from("participants")
    .insert({ account_id: user.id, full_name: d.full_name, date_of_birth: d.date_of_birth, support_needs: d.support_needs || null })
    .select("id").single();
  if (error || !child) fail(1, error?.message ?? "Could not save");
  const { error: cErr } = await supabase.from("consents").insert({
    participant_id: child!.id, guardian_id: user.id, guardian_name: profile.full_name || "Guardian",
    relationship: d.relationship, emergency_contact: d.emergency_contact, photo_consent: d.photo_consent === "on",
  });
  if (cErr) fail(1, cErr.message);
  redirect(`/onboarding?step=1&ok=${enc(`${d.full_name} has been added.`)}`);
}

/** Parent step 3 / learner step 2: choose groups and programs. */
export async function choosePrograms(fd: FormData) {
  const { supabase, user } = await requireProfile({ allowNotOnboarded: true });
  const step = Number(fd.get("step")) || 2;
  const reqs = fd.getAll("req").map(String).map((v) => v.split(":"));
  const ints = fd.getAll("int").map(String).map((v) => v.split(":"));
  if (reqs.length === 0 && ints.length === 0) fail(step, "Choose at least one program, or a group to join.");
  for (const [participant_id, cohort_id] of reqs) {
    const { error } = await supabase.from("enrolments").insert({ participant_id, cohort_id, requested_by: user.id });
    if (error && error.code !== "23505") fail(step, error.message);
  }
  for (const [participant_id, program_id] of ints) {
    const { error } = await supabase.from("program_interests").insert({ participant_id, program_id });
    if (error && error.code !== "23505") fail(step, error.message);
  }
  return finish();
}

/** Volunteer step 2: application. */
const App = z.object({
  availability: z.string().trim().min(3, "Tell us when you are available").max(500),
  motivation: z.string().trim().min(10, "Tell us a little about why you want to serve").max(2000),
  reference_1: z.string().trim().min(5, "Add a first reference (name, relationship, phone or email)").max(300),
  reference_2: z.string().trim().min(5, "Add a second reference").max(300),
});
export async function applyVolunteer(fd: FormData) {
  const { supabase, user } = await requireProfile({ allowNotOnboarded: true });
  const p = App.safeParse(Object.fromEntries(fd));
  if (!p.success) fail(1, p.error.issues[0].message);
  const roles = fd.getAll("roles").map(String).filter((r) => ROLES.includes(r));
  if (roles.length === 0) fail(1, "Choose at least one way to serve.");
  const { error } = await supabase.from("volunteer_applications").insert({ user_id: user.id, roles, ...p.data });
  if (error && error.code !== "23505") fail(1, error.message);
  return finish();
}

async function finish(): Promise<never> {
  const { supabase, user } = await requireProfile({ allowNotOnboarded: true });
  await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
  revalidatePath("/", "layout");
  redirect("/welcome");
}
