import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Field } from "./ui";
import { DAYS, HEARD, HOURS, ROLES, SCENARIO_Q, TEAM_FORM_URL, WHERE } from "@/lib/volunteer";

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title flex items-center gap-2.5"><span className="num text-[11px] font-normal text-faint">{String(n).padStart(2, "0")}</span>{title}</h2>
        {hint && <span className="text-[12px] text-muted">{hint}</span>}
      </div>
      <div className="panel-body space-y-4">{children}</div>
    </section>
  );
}

const chip =
  "flex items-center gap-2.5 rounded-md border border-line-2 bg-surface px-3 py-2.5 text-[13px] has-[:checked]:border-claret has-[:checked]:bg-claret-wash/50";

/** The full volunteer application. `defaultRoles` preselects roles (e.g. from ?role= on the website). */
export function VolunteerForm({
  action,
  defaultRoles = [],
  backHref,
  submitLabel = "Submit application",
}: {
  action: (fd: FormData) => Promise<void>;
  defaultRoles?: string[];
  backHref?: string;
  submitLabel?: string;
}) {
  return (
    <form action={action} className="space-y-5">
      <Section n={1} title="How you'd like to serve">
        <fieldset>
          <legend className="label">Volunteer roles</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLES.map((r) => (
              <label key={r} className={chip}><input type="checkbox" name="roles" value={r} defaultChecked={defaultRoles.includes(r)} className="accent-[#7D1F2E]" /> {r}</label>
            ))}
          </div>
          <p className="hint">Want to teach, mentor or lead a program? Those are team roles. <a className="underline underline-offset-2" href={TEAM_FORM_URL}>Apply on our website</a> instead.</p>
        </fieldset>
        <fieldset>
          <legend className="label">When are you available?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {DAYS.map((d) => <label key={d} className={chip}><input type="checkbox" name="availability_days" value={d} className="accent-[#7D1F2E]" /> {d}</label>)}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="label">Where can you serve?</legend>
            <div className="grid gap-2">
              {WHERE.map((d) => <label key={d} className={chip}><input type="checkbox" name="serve_where" value={d} className="accent-[#7D1F2E]" /> {d}</label>)}
            </div>
          </fieldset>
          <Field label="Hours a month you can give" htmlFor="hpm">
            <select id="hpm" name="hours_per_month" className="input" defaultValue="" required>
              <option value="" disabled>Choose</option>
              {HOURS.map((h) => <option key={h}>{h}</option>)}
            </select>
          </Field>
        </div>
      </Section>

      <Section n={2} title="About you">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City or area you live in" htmlFor="loc"><input id="loc" name="location" className="input" placeholder="For example: Etobicoke" required /></Field>
          <Field label="Best way to reach you" htmlFor="cp">
            <select id="cp" name="contact_pref" className="input" defaultValue="Email"><option>Email</option><option>Phone call</option><option>Text message</option></select>
          </Field>
        </div>
        <Field label="Your skills and experience" htmlFor="sk" hint="Work, volunteering, ministry, languages: anything that helps us place you well.">
          <textarea id="sk" name="skills" rows={3} className="input" required />
        </Field>
        <Field label="Why do you want to serve with Anointed Mission?" htmlFor="mo"><textarea id="mo" name="motivation" rows={3} className="input" required /></Field>
      </Section>

      <Section n={3} title="Working with young people">
        <fieldset>
          <legend className="label">Have you worked or volunteered with young people before?</legend>
          <div className="flex gap-2">
            <label className={chip}><input type="radio" name="youth_experience" value="yes" className="accent-[#7D1F2E]" required /> Yes</label>
            <label className={chip}><input type="radio" name="youth_experience" value="no" className="accent-[#7D1F2E]" /> No</label>
          </div>
        </fieldset>
        <Field label="If yes, tell us briefly" htmlFor="yd" hint="Where, with what ages, and for how long."><textarea id="yd" name="youth_detail" rows={2} className="input" /></Field>
        <Field label={SCENARIO_Q} htmlFor="sc" hint="There's no trick. We want to see how you think."><textarea id="sc" name="scenario" rows={3} className="input" required /></Field>
      </Section>

      <Section n={4} title="Faith">
        <fieldset>
          <legend className="label">Our programs are shaped by our Christian faith, offered and never forced. Are you comfortable serving in that setting?</legend>
          <div className="flex flex-wrap gap-2">
            <label className={chip}><input type="radio" name="faith_fit" value="Yes" className="accent-[#7D1F2E]" required /> Yes</label>
            <label className={chip}><input type="radio" name="faith_fit" value="I would like to talk about it" className="accent-[#7D1F2E]" /> I would like to talk about it</label>
          </div>
        </fieldset>
        <Field label="Church you attend (optional)" htmlFor="ch"><input id="ch" name="church" className="input" /></Field>
      </Section>

      <Section n={5} title="References" hint="Two people, not family members">
        {[1, 2].map((n) => (
          <div key={n} className="grid gap-3 rounded-lg border border-line bg-paper p-3.5 sm:grid-cols-2">
            <p className="text-[12.5px] font-medium text-ink sm:col-span-2">Reference {n}</p>
            <Field label="Full name" htmlFor={`r${n}n`}><input id={`r${n}n`} name={`ref${n}_name`} className="input" required /></Field>
            <Field label="How you know them" htmlFor={`r${n}r`}><input id={`r${n}r`} name={`ref${n}_relation`} className="input" placeholder="Pastor, manager, teacher" required /></Field>
            <Field label="Email" htmlFor={`r${n}e`}><input id={`r${n}e`} name={`ref${n}_email`} type="email" className="input" required /></Field>
            <Field label="Phone" htmlFor={`r${n}p`}><input id={`r${n}p`} name={`ref${n}_phone`} type="tel" className="input" required /></Field>
          </div>
        ))}
      </Section>

      <Section n={6} title="Checks and declarations">
        <fieldset>
          <legend className="label">Do you have a criminal record for which a pardon or record suspension has not been granted?</legend>
          <div className="flex gap-2">
            <label className={chip}><input type="radio" name="record" value="no" className="accent-[#7D1F2E]" required /> No</label>
            <label className={chip}><input type="radio" name="record" value="yes" className="accent-[#7D1F2E]" /> Yes</label>
          </div>
          <p className="hint">A yes does not automatically rule you out. We'll talk with you in confidence.</p>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Accessibility or support needs (optional)" htmlFor="an"><textarea id="an" name="access_needs" rows={2} className="input" /></Field>
          <Field label="How did you hear about us? (optional)" htmlFor="hd">
            <select id="hd" name="heard" className="input" defaultValue=""><option value="">Choose</option>{HEARD.map((h) => <option key={h}>{h}</option>)}</select>
          </Field>
        </div>
        <div className="space-y-2.5 rounded-lg border border-line bg-paper p-4 text-[13px] text-ink-2">
          {[
            ["d_age", "I am 18 or older."],
            ["d_checks", "I understand that serving with young people needs two references, a Vulnerable Sector Check and safeguarding training before I start."],
            ["d_policy", <>I have read and agree to follow the <a className="underline underline-offset-2" href="https://anointedmission.ca/safeguarding/">safeguarding policy</a>.</>],
            ["d_privacy", <>I agree that Anointed Mission can use my details to assess this application, as set out in the <a className="underline underline-offset-2" href="https://anointedmission.ca/privacy/">privacy policy</a>.</>],
            ["d_truth", "The information in this application is true and complete. I understand that false information may end my application or my service."],
          ].map(([n, t]) => (
            <label key={n as string} className="flex items-start gap-2.5"><input type="checkbox" name={n as string} required className="mt-0.5 accent-[#7D1F2E]" /> <span>{t}</span></label>
          ))}
          <div className="border-t border-line pt-3">
            <Field label="Type your full name to sign" htmlFor="sig"><input id="sig" name="signature" className="input" autoComplete="name" required /></Field>
          </div>
        </div>
      </Section>

      <div className="flex items-center justify-between">
        {backHref ? <Link href={backHref} className="text-[13px] text-muted hover:text-ink">Back</Link> : <span />}
        <button className="btn-primary">{submitLabel} <ArrowRight size={15} /></button>
      </div>
    </form>
  );
}
