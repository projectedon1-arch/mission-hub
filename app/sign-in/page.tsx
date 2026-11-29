import Link from "next/link";
import { AuthFrame } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { msg, type SP } from "@/lib/site";
import { magicLink, signIn } from "../auth/actions";

export const metadata = { title: "Sign in" };

export default async function SignIn({ searchParams }: { searchParams: SP }) {
  const { ok, error, next } = await msg(searchParams);
  return (
    <AuthFrame title="Welcome back" lede="Sign in to see your programs, your family's sign-ups and your volunteer journey.">
      <Notice ok={ok} error={error} />
      <form action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="email" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required /></div>
        <button className="btn-gold w-full">Sign in</button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <form action={magicLink} className="space-y-3">
        <label className="label" htmlFor="ml">Email me a sign-in link</label>
        <input className="input" id="ml" name="email" type="email" autoComplete="email" required />
        <button className="btn-line w-full">Send link</button>
      </form>
      <p className="mt-6 flex justify-between text-sm">
        <Link className="underline" href="/forgot-password">Forgot password?</Link>
        <Link className="font-semibold underline" href="/sign-up">Create an account</Link>
      </p>
    </AuthFrame>
  );
}
