import { AuthFrame } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { msg, type SP } from "@/lib/site";
import { setPassword } from "../../auth/actions";

export const metadata = { title: "Choose a new password" };

export default async function NewPassword({ searchParams }: { searchParams: SP }) {
  const { error } = await msg(searchParams);
  return (
    <AuthFrame title="Choose a new password">
      <Notice error={error} />
      <form action={setPassword} className="space-y-4">
        <div><label className="label" htmlFor="password">New password</label><input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required /></div>
        <button className="btn-gold w-full">Save password</button>
      </form>
    </AuthFrame>
  );
}
