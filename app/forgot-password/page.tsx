import { AuthFrame } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { msg, type SP } from "@/lib/site";
import { forgotPassword } from "../auth/actions";

export const metadata = { title: "Reset your password" };

export default async function Forgot({ searchParams }: { searchParams: SP }) {
  const { ok } = await msg(searchParams);
  return (
    <AuthFrame title="Reset your password" lede="We will email you a link to choose a new password.">
      <Notice ok={ok} />
      <form action={forgotPassword} className="space-y-4">
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" required /></div>
        <button className="btn-gold w-full">Send reset link</button>
      </form>
    </AuthFrame>
  );
}
