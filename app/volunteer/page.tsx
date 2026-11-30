import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Shell } from "@/components/Shell";
import { Badge, Field, KeyValue, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { StageTrack } from "@/components/StageTrack";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { STAGES } from "@/lib/volunteer";
import { parseVolunteerApplication } from "@/lib/volunteerApp";
import { VolunteerForm } from "@/components/VolunteerForm";

export const metadata = { title: "Volunteer" };
const enc = encodeURIComponent;

async function apply(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile();
  const parsed = parseVolunteerApplication(fd);
  if ("error" in parsed) redirect(`/volunteer?error=${enc(parsed.error)}`);
  const { error } = await supabase.from("volunteer_applications").insert({ user_id: profile.id, ...(parsed as { row: Record<string, unknown> }).row });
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
                    [app.position ? "Position" : "Roles", app.position ?? app.roles.join(", ")],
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
        <div className="max-w-3xl"><VolunteerForm action={apply} /></div>
      )}
    </Shell>
  );
}
