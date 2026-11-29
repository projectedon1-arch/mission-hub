import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PageHead, Shell } from "@/components/Shell";
import { Notice } from "@/components/Notice";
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
      <PageHead eyebrow="Serve with us" title={<>Volunteer <em>journey.</em></>} lede="Every mentor and helper is referenced, checked and trained before serving with young people. Here is where you are." />
      <Notice ok={ok} error={error} />
      {app ? (
        <div className="card max-w-3xl">
          {app.stage === "declined" || app.stage === "withdrawn" ? (
            <p>This application is {app.stage}. Questions? Email info@anointedmission.ca.</p>
          ) : (
            <>
              <ol className="space-y-3">
                {STAGES.map((s, i) => (
                  <li key={s.key} className="flex items-center gap-3">
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i < idx ? "bg-olive text-white" : i === idx ? "bg-gold text-ink" : "border border-line text-muted"}`}>{i < idx ? "✓" : i + 1}</span>
                    <span className={i === idx ? "font-semibold" : i < idx ? "" : "text-muted"}>{s.label}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-sm text-muted">Roles: {app.roles.join(", ")}</p>
              {app.stage !== "active" && <form action={withdraw} className="mt-4"><button className="text-sm underline">Withdraw my application</button></form>}
            </>
          )}
        </div>
      ) : (
        <form action={apply} className="card max-w-3xl space-y-5">
          <fieldset><legend className="label">How would you like to serve?</legend>
            <div className="grid gap-2 sm:grid-cols-2">{ROLES.map((r) => <label key={r} className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm"><input type="checkbox" name="roles" value={r} /> {r}</label>)}</div>
          </fieldset>
          <div><label className="label" htmlFor="av">When are you available?</label><input className="input" id="av" name="availability" placeholder="For example: Saturday mornings, one weekday evening" required /></div>
          <div><label className="label" htmlFor="mo">Why do you want to serve?</label><textarea className="input" id="mo" name="motivation" rows={4} required /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="r1">Reference 1</label><input className="input" id="r1" name="reference_1" placeholder="Name, relationship, phone or email" required /></div>
            <div><label className="label" htmlFor="r2">Reference 2</label><input className="input" id="r2" name="reference_2" placeholder="Name, relationship, phone or email" required /></div>
          </div>
          <p className="text-xs text-muted">References should not be family members. A Vulnerable Sector Check is required before serving with anyone under 18.</p>
          <button className="btn-gold">Submit application</button>
        </form>
      )}
    </Shell>
  );
}
