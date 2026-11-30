import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "learner" | "parent" | "volunteer" | "instructor" | "staff" | "admin";
export type Profile = { id: string; full_name: string; phone: string | null; role: Role; onboarded: boolean };

export async function requireProfile(opts: { roles?: Role[]; allowNotOnboarded?: boolean } = {}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, onboarded")
    .eq("id", user.id)
    .single<Profile>();
  if (!profile) redirect("/sign-in");
  if (!profile.onboarded && !opts.allowNotOnboarded) redirect("/onboarding");
  if (opts.roles && !opts.roles.includes(profile.role)) redirect("/dashboard");
  return { supabase, user, profile };
}

export const ROLE_LABEL: Record<Role, string> = {
  learner: "Participant",
  parent: "Parent or guardian",
  volunteer: "Volunteer",
  instructor: "Instructor",
  staff: "Staff",
  admin: "Administrator",
};

export const isStaff = (r: Role) => r === "staff" || r === "admin";
export const isInstructor = (r: Role) => r === "instructor" || isStaff(r);

export function ageFrom(dob: string) {
  const d = new Date(dob + "T00:00:00");
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a;
}
