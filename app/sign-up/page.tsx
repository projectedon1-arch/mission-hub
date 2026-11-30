import Link from "next/link";
import { AuthFrame } from "@/components/AuthFrame";
import { Field, Notice } from "@/components/ui";
import { msg, type SP } from "@/lib/site";
import { signUp } from "../auth/actions";

export const metadata = { title: "Create an account" };

export default async function SignUp({ searchParams }: { searchParams: SP }) {
  const { error } = await msg(searchParams);
  return (
    <AuthFrame
      title="Create an account"
      lede="For parents and guardians, participants aged 18 to 25, and volunteers. Young people under 18 are added by a parent or guardian from their account."
      footer={<>Already have an account? <Link className="font-medium text-ink underline underline-offset-2" href="/sign-in">Sign in</Link></>}
    >
      <Notice error={error} />
      <form action={signUp} className="space-y-4">
        <Field label="Full name" htmlFor="full_name"><input className="input" id="full_name" name="full_name" autoComplete="name" required /></Field>
        <Field label="Email" htmlFor="email"><input className="input" id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters.">
          <input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required />
        </Field>
        <label className="flex items-start gap-2.5 rounded-lg border border-line bg-surface p-3 text-[13px] text-ink-2">
          <input type="checkbox" name="adult" className="mt-0.5 accent-[#7D1F2E]" required />
          <span>I am 18 or older and I agree to the <a className="underline underline-offset-2" href="https://anointedmission.ca/terms/">terms of use</a> and <a className="underline underline-offset-2" href="https://anointedmission.ca/privacy/">privacy policy</a>.</span>
        </label>
        <button className="btn-primary w-full">Create account</button>
      </form>
    </AuthFrame>
  );
}
