import Link from "next/link";
import { ArrowRight, ShieldCheck, Users } from "lucide-react";
import { AuthFrame } from "@/components/AuthFrame";
import { ShareLink } from "@/components/ShareLink";
import { Field, Notice } from "@/components/ui";
import { PATHS, isSelfPath } from "@/lib/paths";
import { TEAM_FORM_URL } from "@/lib/volunteer";
import { msg, type SP } from "@/lib/site";
import { signUp } from "../auth/actions";

export const metadata = { title: "Join Mission Hub" };

export default async function SignUp({ searchParams }: { searchParams: SP }) {
  const { error } = await msg(searchParams);
  const sp = await searchParams;
  const as = typeof sp.as === "string" ? sp.as : "";
  const signInFooter = <>Already have an account? <Link className="font-medium text-ink underline underline-offset-2" href="/sign-in">Sign in</Link></>;

  // Young people under 18 are signed up by a parent or guardian.
  if (as === "youth") {
    return (
      <AuthFrame title="Ask a parent or guardian" lede="Anyone aged 10 to 17 joins through a parent or guardian, who gives consent for you. Send them this link and they can sign you up in a few minutes." footer={<Link className="underline underline-offset-2" href="/sign-up">Back to all options</Link>}>
        <ShareLink path="/sign-up?as=parent" />
        <ul className="mt-8 space-y-2.5 text-[13px] text-ink-2">
          <li className="flex gap-2.5"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-muted" /> Every program is free, with screened adults and two adults in every session.</li>
          <li className="flex gap-2.5"><Users size={16} className="mt-0.5 shrink-0 text-muted" /> Your parent or guardian chooses programs with you and can see your schedule.</li>
        </ul>
      </AuthFrame>
    );
  }

  // Step 1: choose who is joining.
  const chosen = isSelfPath(as) || as === "team" ? as : null;
  if (!chosen) {
    return (
      <AuthFrame title="Join Anointed Mission" lede="Every program is free. Tell us who is joining and we'll take you through the right steps." footer={signInFooter}>
        <Notice error={error} />
        <ul className="overflow-hidden rounded-lg border border-line bg-surface">
          {PATHS.map((p) => (
            <li key={p.key} className="border-b border-line last:border-b-0">
              <Link href={`/sign-up?as=${p.key}`} className="group flex items-center gap-3.5 px-4 py-4 hover:bg-[#FBFBF9]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-paper text-ink-2"><p.icon size={17} strokeWidth={1.75} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium text-ink">{p.title}</span><span className="mt-0.5 block text-[12.5px] text-muted">{p.detail}</span></span>
                <ArrowRight size={16} className="text-faint group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 text-[12.5px] text-muted">
          <p>Want to teach, mentor or lead a program? <a className="underline underline-offset-2 hover:text-ink" href={TEAM_FORM_URL}>Apply for a team role</a> on our website. Accepted applicants receive an invite.</p>
          <p>Already invited to the team? <Link className="underline underline-offset-2 hover:text-ink" href="/sign-up?as=team">Create your account</Link>.</p>
        </div>
      </AuthFrame>
    );
  }

  // Step 2: create the account.
  const label = chosen === "team" ? "Team member" : PATHS.find((p) => p.key === chosen)!.title;
  return (
    <AuthFrame
      title="Create your account"
      lede={chosen === "team" ? "Use the email address your invite was sent to. Your role is applied automatically." : "Next, we'll ask a few quick questions to set things up."}
      footer={signInFooter}
    >
      <div className="mb-6 flex items-center justify-between rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[13px]">
        <span><span className="text-muted">Joining as</span> <span className="font-medium text-ink">{label}</span></span>
        <Link href="/sign-up" className="text-[12.5px] text-muted underline-offset-2 hover:text-ink hover:underline">Change</Link>
      </div>
      <Notice error={error} />
      <form action={signUp} className="space-y-4">
        <input type="hidden" name="as" value={chosen} />
        <input type="hidden" name="role" value={typeof sp.role === "string" ? sp.role : ""} />
        <Field label="Your full name" htmlFor="full_name"><input className="input" id="full_name" name="full_name" autoComplete="name" required /></Field>
        <Field label="Email" htmlFor="email"><input className="input" id="email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters.">
          <input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required />
        </Field>
        <label className="flex items-start gap-2.5 rounded-lg border border-line bg-surface p-3 text-[13px] text-ink-2">
          <input type="checkbox" name="adult" className="mt-0.5 accent-[#7D1F2E]" required />
          <span>I am 18 or older and I agree to the <a className="underline underline-offset-2" href="https://anointedmission.ca/terms/">terms of use</a> and <a className="underline underline-offset-2" href="https://anointedmission.ca/privacy/">privacy policy</a>.</span>
        </label>
        <button className="btn-primary w-full">Create account and continue</button>
      </form>
    </AuthFrame>
  );
}
