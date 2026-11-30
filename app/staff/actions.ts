"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { safeNext } from "@/lib/site";

const enc = encodeURIComponent;
const ALLOWED = ["approved", "waitlisted", "declined", "withdrawn"];

export async function decideEnrolment(fd: FormData) {
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  const back = safeNext(String(fd.get("back") || "/staff/enrolments"));
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  if (!ALLOWED.includes(status)) redirect(back);
  const note = fd.has("note") ? String(fd.get("note") || "") || null : undefined;
  const { error } = await supabase.from("enrolments").update(note === undefined ? { status } : { status, note }).eq("id", id);
  const sep = back.includes("?") ? "&" : "?";
  if (error) redirect(`${back}${sep}error=${enc(error.message)}`);
  revalidatePath("/", "layout");
  redirect(`${back}${sep}ok=${enc(`Marked as ${status}.`)}`);
}
