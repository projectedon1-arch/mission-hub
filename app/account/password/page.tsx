import { AuthFrame } from "@/components/AuthFrame";
import { Field, Notice } from "@/components/ui";
import { msg, type SP } from "@/lib/site";
import { setPassword } from "../../auth/actions";

export const metadata = { title: "Choose a new password" };

export default async function NewPassword({ searchParams }: { searchParams: SP }) {
  const { error } = await msg(searchParams);
  return (
    <AuthFrame title="Choose a new password">
      <Notice error={error} />
      <form action={setPassword} className="space-y-4">
        <Field label="New password" htmlFor="password" hint="At least 10 characters.">
          <input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required />
        </Field>
        <button className="btn-primary w-full">Save password</button>
      </form>
    </AuthFrame>
  );
}
