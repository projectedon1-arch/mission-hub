import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
import { ageFrom, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Programs" };
const enc = encodeURIComponent;

async function requestPlace(fd: FormData) {
  "use server";
  const { supabase, profile } = await requireProfile();
  const participant_id = String(fd.get("participant_id") || "");
  const cohort_id = String(fd.get("cohort_id") || "");
  if (!participant_id || !cohort_id) redirect(`/programs?error=${enc("Choose who is joining.")}`);
  const { error } = await supabase.from("enrolments").insert({ participant_id, cohort_id, requested_by: profile.id });
  if (error) {
    const m = error.code === "23505" ? "That person has already requested this group." : error.message;
    redirect(`/programs?error=${enc(m)}`);
  }
  revalidatePath("/dashboard");
  redirect(`/dashboard?ok=${enc("Request sent. We will confirm the place by email.")}`);
}

export default async function Programs({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { error } = await msg(searchParams);
  const [{ data: programs }, { data: people }] = await Promise.all([
    supabase.from("programs").select("id, title, summary, age_min, age_max, cohorts(id, name, starts_on, schedule_note, location, open_for_requests)").eq("active", true).order("sort"),
    supabase.from("participants").select("id, full_name, date_of_birth").eq("account_id", profile.id).order("full_name"),
  ]);
  const canRequest = (people?.length ?? 0) > 0;

  return (
    <Shell profile={profile}>
      <PageHead eyebrow="Free programs" title={<>Choose a <em>program.</em></>} lede="Every program is free. Request a place in an open group and our team will confirm it." />
      <Notice error={error} />
      {!canRequest && (profile.role === "parent" || profile.role === "learner") && (
        <div className="card mb-6 border-gold bg-gold-light/40"><p className="text-sm">{profile.role === "parent" ? <>First <Link className="font-semibold underline" href="/family">add your child and give consent</Link>, then come back to request a place.</> : <>Add your details under <Link className="font-semibold underline" href="/family">My details</Link> first.</>}</p></div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {programs?.map((p: any) => {
          const open = (p.cohorts ?? []).filter((c: any) => c.open_for_requests);
          const eligible = (people ?? []).filter((x) => { const a = ageFrom(x.date_of_birth); return a >= p.age_min && a <= p.age_max; });
          return (
            <article key={p.id} className="card flex flex-col">
              <p className="eyebrow">Ages {p.age_min} to {p.age_max}</p>
              <h2 className="mt-1 text-2xl">{p.title}</h2>
              <p className="mt-2 text-sm text-muted">{p.summary}</p>
              <div className="mt-4 space-y-3">
                {open.length === 0 && <p className="text-sm text-muted">New groups are being scheduled. Check back soon or email info@anointedmission.ca.</p>}
                {open.map((c: any) => (
                  <form key={c.id} action={requestPlace} className="rounded-xl border border-line p-3">
                    <input type="hidden" name="cohort_id" value={c.id} />
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted">{[c.schedule_note, c.location, c.starts_on && `Starts ${c.starts_on}`].filter(Boolean).join(" · ")}</p>
                    {eligible.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <select name="participant_id" className="input !w-auto !py-1.5" aria-label="Who is joining">
                          {eligible.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}
                        </select>
                        <button className="btn-gold !py-1.5">Request a place</button>
                      </div>
                    ) : canRequest ? <p className="mt-2 text-xs text-muted">No one in your account is in this age range.</p> : null}
                  </form>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
