import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Shell } from "@/components/Shell";
import { Badge, Field, KeyValue, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { StageTrack } from "@/components/StageTrack";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { ROLES, STAGES } from "@/lib/volunteer";

export const metadata = { title: "Volunteer" };
const enc = encodeURIComponent;

const App = z.object({
  availability: z.string().trim().min(3, "Tell us when you are available").max(500),
  motivation: z.string().trim().min(10, "Tell us a little about why you want to serve").max(2000),
  reference_1: z.string().trim().min(5, "Add a first reference (name, relationship, phone or email)").max(300),
  reference_2: z.string().trim().min(5, "Add a second reference").max(300),
});

async function apply(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile();
  const p = App.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/volunteer?error=${enc(p.error.issues[0].message)}`);
  const roles = fd.getAll("roles").map(String).filter((r) => ROLES.includes(r));
  if (roles.length === 0) redirect(`/volunteer?error=${enc("Choose at least one way to serve.")}`);
  const { error } = await supabase.from("volunteer_applications").insert({ user_id: profile.id, roles, ...p.data });
  if (error) redirect(`/volunteer?error=${enc(error.code === "23505" ? "You have already applied." : error.message)}`);
  revalidatePath("/volunteer");
  redirect(`/volunteer?ok=${enc("Thank you. Your application is in, and we will be in touch about references.")}`);
}

async function withdraw() {
  "use server";
  const { supabase, profile } = await requireProfile();
  await supabase.from("volunteer_applications").update({ stage: "withdrawn" }).eq("user_id", profile.id);
  revalidatePath("/volunteer");
  redirect(`/volunteer?ok=${enc("Your application has been withdrawn.")}`);
}

export default async function Volunteer({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { ok, error } = await msg(searchParams);
  const { data: app } = await supabase.from("volunteer_applications").select("*").eq("user_id", profile.id).maybeSingle();
  const idx = app ? STAGES.findIndex((s) => s.key === app.stage) : -1;

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Mine" title="Volunteering" description="Every mentor and helper is referenced, checked and trained before serving with young people." />
      <Notice ok={ok} error={error} />
      {app ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Panel title="Your application" action={<span className="num text-[12px] text-muted">Applied {fmtDate(app.created_at)}</span>}>
            {app.stage === "declined" || app.stage === "withdrawn" ? (
              <p className="text-[13px] text-muted">This application is {app.stage}. Questions? Email info@anointedmission.ca.</p>
            ) : (
              <>
                <StageTrack index={idx} />
                <div className="mt-6 border-t border-line pt-5">
                  <KeyValue items={[
                    ["Roles", app.roles.join(", ")],
                    ["Availability", app.availability],
                    ["References", app.references_checked ? <Badge key="r" tone="ok">Checked</Badge> : <Badge key="r">Pending</Badge>],
                    ["Vulnerable Sector Check", app.vsc_cleared ? <Badge key="v" tone="ok">Cleared</Badge> : <Badge key="v">Pending</Badge>],
                    ["Training", app.training_completed ? <Badge key="t" tone="ok">Complete</Badge> : <Badge key="t">Pending</Badge>],
                  ]} />
                </div>
                {app.stage !== "active" && <form action={withdraw} className="mt-5 border-t border-line pt-3"><button className="text-[12.5px] text-muted underline-offset-2 hover:text-bad hover:underline">Withdraw my application</button></form>}
              </>
            )}
          </Panel>
          <Panel title="What happens next">
            <ol className="space-y-3 text-[13px] text-ink-2">
              {["We contact your two references.", "You complete a Vulnerable Sector Check with your local police service.", "You complete our safeguarding training.", "You serve an introductory period alongside an experienced leader."].map((t, i) => (
                <li key={i} className="grid grid-cols-[22px_1fr] gap-2"><span className="num text-[12px] text-faint">{i + 1}.</span>{t}</li>
              ))}
            </ol>
          </Panel>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Panel title="Apply to volunteer">
            <form action={apply} className="space-y-5">
              <fieldset>
                <legend className="label">How would you like to serve?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ROLES.map((r) => (
                    <label key={r} className="flex items-center gap-2.5 rounded-md border border-line-2 bg-surface px-3 py-2.5 text-[13px] has-[:checked]:border-claret has-[:checked]:bg-claret-wash/50">
                      <input type="checkbox" name="roles" value={r} className="accent-[#7D1F2E]" /> {r}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="When are you available?" htmlFor="av"><input className="input" id="av" name="availability" placeholder="For example: Saturday mornings, one weekday evening" required /></Field>
              <Field label="Why do you want to serve?" htmlFor="mo"><textarea className="input" id="mo" name="motivation" rows={4} required /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Reference 1" htmlFor="r1" hint="Name, relationship, phone or email."><input className="input" id="r1" name="reference_1" required /></Field>
                <Field label="Reference 2" htmlFor="r2" hint="Not a family member."><input className="input" id="r2" name="reference_2" required /></Field>
              </div>
              <button className="btn-primary">Submit application</button>
            </form>
          </Panel>
          <Panel title="Before you apply">
            <ul className="space-y-2.5 text-[13px] text-ink-2">
              <li>You'll need two references who are not family members.</li>
              <li>A Vulnerable Sector Check is required before serving with anyone under 18.</li>
              <li>All volunteers complete safeguarding training and an introductory period.</li>
            </ul>
          </Panel>
        </div>
      )}
    </Shell>
  );
}
