import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Shell } from "@/components/Shell";
import { Field, KeyValue, Notice, PageHeader, Panel } from "@/components/ui";
import { ROLE_LABEL, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Account" };
const enc = encodeURIComponent;
const Schema = z.object({ full_name: z.string().trim().min(2, "Enter your full name").max(120), phone: z.string().trim().max(30).optional() });

async function save(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile();
  const p = Schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/account?error=${enc(p.error.issues[0].message)}`);
  const { error } = await supabase.from("profiles").update({ full_name: p.data.full_name, phone: p.data.phone || null }).eq("id", profile.id);
  if (error) redirect(`/account?error=${enc(error.message)}`);
  revalidatePath("/", "layout");
  redirect(`/account?ok=${enc("Saved.")}`);
}

export default async function Account({ searchParams }: { searchParams: SP }) {
  const { profile, user } = await requireProfile();
  const { ok, error } = await msg(searchParams);
  return (
    <Shell profile={profile}>
      <PageHeader title="Account" description="Your details and sign-in settings." />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Profile">
          <form action={save} className="space-y-4">
            <Field label="Full name" htmlFor="fn"><input className="input" id="fn" name="full_name" defaultValue={profile.full_name} required /></Field>
            <Field label="Phone" htmlFor="ph"><input className="input" id="ph" name="phone" type="tel" defaultValue={profile.phone ?? ""} /></Field>
            <button className="btn-primary">Save changes</button>
          </form>
        </Panel>
        <Panel title="Sign-in">
          <KeyValue items={[["Email", user.email ?? ""], ["Role", ROLE_LABEL[profile.role]]]} />
          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            <Link href="/account/password" className="btn-secondary">Change password</Link>
            <form action="/auth/sign-out" method="post"><button className="btn-ghost">Sign out</button></form>
          </div>
        </Panel>
      </div>
    </Shell>
  );
}
