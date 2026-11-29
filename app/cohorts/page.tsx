import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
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
    supabase.from("cohorts").select("id, name, starts_on, schedule_note, location, open_for_requests, programs(title), enrolments(status)").order("created_at", { ascending: false }),
    supabase.from("programs").select("id, title").order("sort"),
  ]);
  const staff = isStaff(profile.role);

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Groups" title={<>Groups, sessions <em>and attendance.</em></>} />
      <Notice ok={ok} error={error} />
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-2">
          {(cohorts ?? []).map((c: any) => {
            const approved = (c.enrolments ?? []).filter((e: any) => e.status === "approved").length;
            return (
              <div key={c.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="eyebrow">{c.programs?.title}</p>
                  <h3 className="text-lg font-semibold">{c.name}</h3>
                  <p className="text-xs text-muted">{[c.schedule_note, c.location, c.starts_on && `Starts ${c.starts_on}`].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 text-sm">{approved} enrolled · {c.open_for_requests ? "open for requests" : "closed to new requests"}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/cohorts/${c.id}`} className="btn-gold !py-1.5">Sessions</Link>
                  {staff && <form action={toggle}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="open" value={c.open_for_requests ? "0" : "1"} /><button className="btn-line !py-1.5">{c.open_for_requests ? "Close" : "Open"}</button></form>}
                </div>
              </div>
            );
          })}
          {(cohorts ?? []).length === 0 && <p className="text-muted">No groups yet.{staff ? " Create the first one." : ""}</p>}
        </section>
        {staff && (
          <form action={createCohort} className="card space-y-3">
            <h2 className="text-2xl">New group</h2>
            <div><label className="label" htmlFor="pg">Program</label><select id="pg" name="program_id" className="input" required>{(programs ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
            <div><label className="label" htmlFor="nm">Group name</label><input id="nm" name="name" className="input" placeholder="Winter 2027, ages 13 to 15" required /></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="st">Starts</label><input id="st" type="date" name="starts_on" className="input" /></div><div><label className="label" htmlFor="en">Ends</label><input id="en" type="date" name="ends_on" className="input" /></div></div>
            <div><label className="label" htmlFor="sc">Schedule</label><input id="sc" name="schedule_note" className="input" placeholder="Saturdays, 10:00 am" /></div>
            <div><label className="label" htmlFor="lo">Location</label><input id="lo" name="location" className="input" placeholder="1780 Albion Rd, or Online" /></div>
            <button className="btn-gold w-full">Create group</button>
          </form>
        )}
      </div>
    </Shell>
  );
}
