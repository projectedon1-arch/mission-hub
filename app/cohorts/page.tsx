import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Shell } from "@/components/Shell";
import { Badge, Empty, Field, Notice, PageHeader, Panel, fmtDate } from "@/components/ui";
import { CalendarPlus, ChevronRight } from "lucide-react";
import { isStaff, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Groups" };
const enc = encodeURIComponent;

async function createCohort(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  const name = String(fd.get("name") || "").trim();
  const program_id = String(fd.get("program_id") || "");
  if (!name || !program_id) redirect(`/cohorts?error=${enc("Choose a program and give the group a name.")}`);
  const { error } = await supabase.from("cohorts").insert({
    program_id, name,
    starts_on: String(fd.get("starts_on") || "") || null,
    ends_on: String(fd.get("ends_on") || "") || null,
    schedule_note: String(fd.get("schedule_note") || "") || null,
    location: String(fd.get("location") || "") || null,
    age_min: Number(fd.get("age_min")) || null,
    age_max: Number(fd.get("age_max")) || null,
  });
  if (error) redirect(`/cohorts?error=${enc(error.message)}`);
  revalidatePath("/cohorts");
  redirect(`/cohorts?ok=${enc("Group created and open for requests.")}`);
}

async function toggle(fd: FormData) {
  "use server";
  const { supabase } = await requireProfile({ roles: ["staff", "admin"] });
  await supabase.from("cohorts").update({ open_for_requests: fd.get("open") === "1" }).eq("id", String(fd.get("id")));
  revalidatePath("/cohorts");
  redirect("/cohorts");
}

export default async function Cohorts({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["instructor", "staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const [{ data: cohorts }, { data: programs }] = await Promise.all([
    supabase.from("cohorts").select("id, name, starts_on, ends_on, schedule_note, location, open_for_requests, programs(title), enrolments(status), sessions(starts_at)").order("created_at", { ascending: false }),
    supabase.from("programs").select("id, title").order("sort"),
  ]);
  const staff = isStaff(profile.role);
  const now = Date.now();
  const rows = (cohorts ?? []) as any[];

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Teaching" title="Groups and register" description="Each group is one run of a program. Open a group to add sessions and take attendance." />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Panel title="Groups" bodyClass="" action={<span className="num text-[12px] text-muted">{rows.length}</span>}>
          {rows.length === 0 ? (
            <Empty icon={CalendarPlus} title="No groups yet">{staff ? "Create the first group with the form." : "Groups appear here once staff create them."}</Empty>
          ) : (
            <table className="tbl">
              <thead><tr><th>Group</th><th>Schedule</th><th className="text-right">Enrolled</th><th>Next session</th><th>Requests</th>{staff && <th />}<th /></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const enrolled = (c.enrolments ?? []).filter((e: any) => e.status === "approved").length;
                  const next = (c.sessions ?? []).map((x: any) => x.starts_at).filter((d: string) => new Date(d).getTime() >= now).sort()[0];
                  return (
                    <tr key={c.id}>
                      <td><Link href={`/cohorts/${c.id}`} className="font-medium text-ink hover:underline">{c.name}</Link><div className="text-[12px] text-muted">{c.programs?.title}</div></td>
                      <td className="text-[12.5px]">{c.schedule_note ?? "Not set"}<div className="text-[12px] text-muted">{c.location}</div></td>
                      <td className="num text-right">{enrolled}</td>
                      <td className="num text-[12.5px]">{next ? fmtDate(next) : <span className="text-faint">None</span>}</td>
                      <td>{c.open_for_requests ? <Badge tone="ok">Open</Badge> : <Badge>Closed</Badge>}</td>
                      {staff && (
                        <td><form action={toggle}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="open" value={c.open_for_requests ? "0" : "1"} /><button className="btn-ghost btn-sm">{c.open_for_requests ? "Close" : "Open"}</button></form></td>
                      )}
                      <td><Link href={`/cohorts/${c.id}`} aria-label={`Open ${c.name}`} className="text-faint hover:text-ink"><ChevronRight size={16} /></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Panel>
        {staff && (
          <Panel title="New group">
            <form action={createCohort} className="space-y-4">
              <Field label="Program" htmlFor="pg"><select id="pg" name="program_id" className="input" required>{(programs ?? []).map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
              <Field label="Group name" htmlFor="nm" hint="For example: Winter 2027, ages 13 to 15."><input id="nm" name="name" className="input" required /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Starts" htmlFor="st"><input id="st" type="date" name="starts_on" className="input" /></Field>
                <Field label="Ends" htmlFor="en"><input id="en" type="date" name="ends_on" className="input" /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Youngest age" htmlFor="amin" hint="Optional."><input id="amin" type="number" min="10" max="25" name="age_min" className="input num" /></Field>
                <Field label="Oldest age" htmlFor="amax" hint="Optional."><input id="amax" type="number" min="10" max="25" name="age_max" className="input num" /></Field>
              </div>
              <Field label="Schedule" htmlFor="sc"><input id="sc" name="schedule_note" className="input" placeholder="Saturdays, 10:00 am" /></Field>
              <Field label="Location" htmlFor="lo"><input id="lo" name="location" className="input" placeholder="1780 Albion Rd, or Online" /></Field>
              <button className="btn-primary w-full">Create group</button>
            </form>
          </Panel>
        )}
      </div>
    </Shell>
  );
}
