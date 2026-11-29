import Link from "next/link";
import { AuthFrame } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { msg, type SP } from "@/lib/site";
import { signUp } from "../auth/actions";

export const metadata = { title: "Create an account" };

export default async function SignUp({ searchParams }: { searchParams: SP }) {
  const { error } = await msg(searchParams);
  return (
    <AuthFrame
      title="Create your account"
      lede="Accounts are for adults: participants aged 18 to 25, parents and guardians, and volunteers. A parent or guardian signs up young people under 18 from their own account."
    >
      <Notice error={error} />
      <form action={signUp} className="space-y-4">
        <div><label className="label" htmlFor="full_name">Full name</label><input className="input" id="full_name" name="full_name" autoComplete="name" required /></div>
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="email" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required /><p className="mt-1 text-xs text-muted">At least 10 characters.</p></div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="adult" className="mt-1" required /> I am 18 or older, and I agree to the <a className="underline" href="https://anointedmission.ca/terms/">terms of use</a> and <a className="underline" href="https://anointedmission.ca/privacy/">privacy policy</a>.</label>
        <button className="btn-gold w-full">Create account</button>
      </form>
      <p className="mt-6 text-center text-sm">Already have an account? <Link className="font-semibold underline" href="/sign-in">Sign in</Link></p>
    </AuthFrame>
  );
}
