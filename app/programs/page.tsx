import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";

export const metadata = { title: "Programs" };

const BANDS = [
  { key: "all", label: "All ages" },
  { key: "10-12", label: "10 to 12", min: 10, max: 12 },
  { key: "13-17", label: "13 to 17", min: 13, max: 17 },
  { key: "18-25", label: "18 to 25", min: 18, max: 25 },
] as const;

export default async function Programs({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile();
  const { error } = await msg(searchParams);
  const sp = await searchParams;
  const band = BANDS.find((b) => b.key === sp.ages) ?? BANDS[0];
  const { data } = await supabase
    .from("programs")
    .select("id, slug, title, summary, age_min, age_max, cohorts(id, open_for_requests)")
    .eq("active", true)
    .order("sort");
  const programs = ((data ?? []) as any[]).filter((p) => !("min" in band) || (p.age_min <= band.max && p.age_max >= band.min));

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Catalogue" title="Programs" description="Every program is free. Choose one to see its groups and request a place." />
      <Notice error={error} />
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by age">
        {BANDS.map((b) => (
          <Link
            key={b.key}
            href={b.key === "all" ? "/programs" : `/programs?ages=${b.key}`}
            aria-current={b.key === band.key ? "true" : undefined}
            className={`rounded-md border px-3 py-1.5 text-[12.5px] ${b.key === band.key ? "border-ink bg-ink text-white" : "border-line-2 bg-surface text-ink-2 hover:bg-sunken"}`}
          >
            {b.label}
          </Link>
        ))}
      </div>
      <div className="panel overflow-hidden">
        <ul>
          {programs.map((p, i) => {
            const open = (p.cohorts ?? []).filter((c: any) => c.open_for_requests).length;
            return (
              <li key={p.id} className="border-b border-line last:border-b-0">
                <Link href={`/programs/${p.slug}`} className="group grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 hover:bg-[#FBFBF9] sm:grid-cols-[36px_minmax(0,1fr)_110px_150px_20px]">
                  <span className="num text-[12px] text-faint">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium text-ink">{p.title}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-muted">{p.summary}</span>
                  </span>
                  <span className="num hidden text-[12.5px] text-ink-2 sm:block">Ages {p.age_min} to {p.age_max}</span>
                  <span className="hidden sm:block">{open > 0 ? <Badge tone="ok">{open} open group{open > 1 ? "s" : ""}</Badge> : <Badge>Scheduling</Badge>}</span>
                  <ChevronRight size={16} className="text-faint group-hover:text-ink" />
                </Link>
              </li>
            );
          })}
          {programs.length === 0 && <li className="px-5 py-10 text-center text-[13px] text-muted">No programs for this age range.</li>}
        </ul>
      </div>
    </Shell>
  );
}
