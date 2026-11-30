"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext, siteUrl } from "@/lib/site";

const enc = encodeURIComponent;

export async function signIn(fd: FormData) {
  const email = String(fd.get("email") || "").trim();
  const password = String(fd.get("password") || "");
  const next = safeNext(String(fd.get("next") || ""));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/sign-in?error=${enc("That email and password did not match. Try again or use a sign-in link.")}&next=${enc(next)}`);
  redirect(next);
}

export async function magicLink(fd: FormData) {
  const email = String(fd.get("email") || "").trim();
  if (!z.string().email().safeParse(email).success) redirect(`/sign-in?error=${enc("Enter a valid email address.")}`);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback`, shouldCreateUser: false },
  });
  if (error) redirect(`/sign-in?error=${enc("We could not send a link to that address. If you are new, create an account first.")}`);
  redirect(`/sign-in?ok=${enc("Check your email for a sign-in link.")}`);
}

const SignUp = z.object({
  as: z.enum(["parent", "learner", "volunteer", "team"]),
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(10, "Use at least 10 characters for your password"),
  adult: z.literal("on", { errorMap: () => ({ message: "Please confirm you are 18 or older" }) }),
});

export async function signUp(fd: FormData) {
  const as = String(fd.get("as") || "");
  const role = String(fd.get("role") || "");
  const back = `/sign-up${as ? `?as=${enc(as)}${role ? `&role=${enc(role)}` : ""}&` : "?"}`;
  const parsed = SignUp.safeParse(Object.fromEntries(fd));
  if (!parsed.success) redirect(`${back}error=${enc(parsed.error.issues[0].message)}`);
  const { full_name, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, requested_role: parsed.data.as, role_interest: String(fd.get("role") || "").slice(0, 40) }, emailRedirectTo: `${await siteUrl()}/auth/callback?next=/onboarding` },
  });
  if (error) {
    const m = /registered|exists/i.test(error.message) ? "An account with that email already exists. Sign in instead." : error.message;
    redirect(`${back}error=${enc(m)}`);
  }
  if (data.session) redirect("/onboarding");
  redirect(`/sign-in?ok=${enc("Account created. Check your email to confirm your address, then sign in.")}`);
}

export async function forgotPassword(fd: FormData) {
  const email = String(fd.get("email") || "").trim();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await siteUrl()}/auth/callback?next=/account/password` });
  redirect(`/forgot-password?ok=${enc("If that email has an account, a reset link is on its way.")}`);
}

export async function setPassword(fd: FormData) {
  const password = String(fd.get("password") || "");
  if (password.length < 10) redirect(`/account/password?error=${enc("Use at least 10 characters.")}`);
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`/account/password?error=${enc(error.message)}`);
  redirect(`/dashboard?ok=${enc("Your password has been updated.")}`);
}
