import Link from "next/link";
import { AuthFrame } from "@/components/AuthFrame";
import { Field, Notice } from "@/components/ui";
import { msg, type SP } from "@/lib/site";
import { magicLink, signIn } from "../auth/actions";

export const metadata = { title: "Sign in" };

export default async function SignIn({ searchParams }: { searchParams: SP }) {
  const { ok, error, next } = await msg(searchParams);
  return (
    <AuthFrame
      title="Sign in"
      lede="Welcome back to Mission Hub."
      footer={<>New to Anointed Mission? <Link className="font-medium text-ink underline underline-offset-2" href="/sign-up">Create an account</Link></>}
    >
      <Notice ok={ok} error={error} />
      <form action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" htmlFor="email"><input className="input" id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" htmlFor="password">
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <div className="flex items-center justify-between pt-1">
          <Link className="text-[12.5px] text-muted underline-offset-2 hover:text-ink hover:underline" href="/forgot-password">Forgot password?</Link>
          <button className="btn-primary min-w-[120px]">Sign in</button>
        </div>
      </form>
      <details className="mt-8 rounded-lg border border-line bg-surface">
        <summary className="cursor-pointer list-none px-4 py-3 text-[13px] font-medium text-ink-2 [&::-webkit-details-marker]:hidden">Sign in with an email link instead</summary>
        <form action={magicLink} className="flex gap-2 border-t border-line p-4">
          <input className="input" name="email" type="email" autoComplete="email" placeholder="you@example.com" aria-label="Email for sign-in link" required />
          <button className="btn-secondary">Send link</button>
        </form>
      </details>
    </AuthFrame>
  );
}
