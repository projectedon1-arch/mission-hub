import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Avatar, Notice, PageHeader, fmtDate } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { STAGES } from "@/lib/volunteer";

export const metadata = { title: "Screening" };

function Check3({ on, label }: { on: boolean; label: string }) {
  return (
    <span title={`${label}: ${on ? "done" : "pending"}`} className={`inline-flex items-center gap-1 font-mono text-[10.5px] ${on ? "text-ok" : "text-faint"}`}>
      {on ? <Check size={11} strokeWidth={2.5} /> : <Minus size={11} />}{label}
    </span>
  );
}

export default async function Screening({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const { data } = await supabase.from("volunteer_applications").select("id, stage, roles, position, created_at, updated_at, references_checked, vsc_cleared, training_completed, introductory_ends_on, profiles(full_name)").order("created_at");
  const apps = (data ?? []) as any[];
  const closed = apps.filter((a) => a.stage === "declined" || a.stage === "withdrawn");

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Administration" title="Screening" description="Volunteers and invited team members. Each column is a step. Nobody can be marked as serving until references, the Vulnerable Sector Check and training are all complete." />
      <Notice ok={ok} error={error} />
      <div className="-mx-4 overflow-x-auto px-4 pb-2 lg:-mx-8 lg:px-8">
        <div className="grid min-w-[1080px] grid-cols-6 gap-3">
          {STAGES.map((s, i) => {
            const col = apps.filter((a) => a.stage === s.key);
            return (
              <section key={s.key} className="flex min-h-[320px] flex-col rounded-[10px] border border-line bg-sunken/60">
                <header className="flex items-center justify-between px-3 py-2.5">
                  <span className="flex items-center gap-2 text-[12.5px] font-medium text-ink"><span className="num text-[11px] text-faint">{i + 1}</span>{s.label}</span>
                  <span className="num text-[11.5px] text-muted">{col.length}</span>
                </header>
                <ul className="flex-1 space-y-2 px-2 pb-2">
                  {col.map((a) => (
                    <li key={a.id}>
                      <Link href={`/staff/volunteers/${a.id}`} className="block rounded-lg border border-line bg-surface p-3 transition hover:border-line-2 hover:shadow-sm">
                        <span className="flex items-center gap-2"><Avatar name={a.profiles?.full_name} size={22} /><span className="truncate text-[13px] font-medium text-ink">{a.profiles?.full_name}</span></span>
                        <span className="mt-1.5 block truncate text-[12px] text-muted">{a.position ?? a.roles.join(", ")}</span>{a.position && <span className="mt-1 inline-block rounded bg-sunken px-1.5 text-[10.5px] text-ink-2">Team role</span>}
                        <span className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1"><Check3 on={a.references_checked} label="REF" /><Check3 on={a.vsc_cleared} label="VSC" /><Check3 on={a.training_completed} label="TRN" /></span>
                        <span className="num mt-2 block text-[10.5px] text-faint">Since {fmtDate(a.updated_at)}</span>
                      </Link>
                    </li>
                  ))}
                  {col.length === 0 && <li className="px-1 py-6 text-center text-[12px] text-faint">Empty</li>}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
      {closed.length > 0 && (
        <p className="mt-6 text-[12.5px] text-muted">
          Closed: {closed.map((a, i) => <span key={a.id}>{i ? ", " : ""}<Link className="underline underline-offset-2" href={`/staff/volunteers/${a.id}`}>{a.profiles?.full_name}</Link> ({a.stage})</span>)}
        </p>
      )}
    </Shell>
  );
}
