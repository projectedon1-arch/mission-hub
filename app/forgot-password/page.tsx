import Link from "next/link";
import { AuthFrame } from "@/components/AuthFrame";
import { Field, Notice } from "@/components/ui";
import { msg, type SP } from "@/lib/site";
import { forgotPassword } from "../auth/actions";

export const metadata = { title: "Reset your password" };

export default async function Forgot({ searchParams }: { searchParams: SP }) {
  const { ok } = await msg(searchParams);
  return (
    <AuthFrame title="Reset your password" lede="Enter your email and we will send you a link to choose a new password." footer={<Link className="underline underline-offset-2" href="/sign-in">Back to sign in</Link>}>
      <Notice ok={ok} />
      <form action={forgotPassword} className="space-y-4">
        <Field label="Email" htmlFor="email"><input className="input" id="email" name="email" type="email" autoComplete="email" required /></Field>
        <button className="btn-primary w-full">Send reset link</button>
      </form>
    </AuthFrame>
  );
}
