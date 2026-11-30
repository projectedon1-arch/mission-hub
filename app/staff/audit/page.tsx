import Link from "next/link";
import { ScrollText } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Avatar, Badge, Empty, PageHeader } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { describe } from "@/lib/audit";
import { type SP } from "@/lib/site";

export const metadata = { title: "Audit log" };
const PAGE = 50;

export default async function Audit({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const sp = await searchParams;
  const page = Math.max(0, Number(sp.page) || 0);
  const { data, count } = await supabase
    .from("audit_log")
    .select("id, action, table_name, row_id, at, profiles:actor(full_name)", { count: "exact" })
    .order("at", { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE - 1);
  const rows = (data ?? []) as any[];

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Administration" title="Audit log" description="An automatic, permanent record of changes to roles, participants, consents, enrolments, attendance, screening and activity logs. It cannot be edited from the portal." />
      <section className="panel overflow-x-auto">
        {rows.length === 0 ? <Empty icon={ScrollText} title="No entries yet" /> : (
          <table className="tbl">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Record</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="num whitespace-nowrap text-[12.5px]">{new Date(a.at).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td><span className="flex items-center gap-2"><Avatar name={a.profiles?.full_name ?? "System"} size={22} />{a.profiles?.full_name ?? "System"}</span></td>
                  <td><Badge tone={a.action === "insert" ? "ok" : a.action === "update" ? "info" : "bad"}>{a.action}</Badge> <span className="ml-1 text-ink-2">{describe(a.action, a.table_name)}</span></td>
                  <td className="num text-[11.5px] text-faint">{a.row_id?.slice(0, 8) ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <div className="mt-4 flex items-center justify-between text-[12.5px] text-muted">
        <span className="num">{count ?? 0} entries</span>
        <span className="flex gap-2">
          {page > 0 && <Link className="btn-secondary btn-sm" href={`/staff/audit?page=${page - 1}`}>Newer</Link>}
          {(page + 1) * PAGE < (count ?? 0) && <Link className="btn-secondary btn-sm" href={`/staff/audit?page=${page + 1}`}>Older</Link>}
        </span>
      </div>
    </Shell>
  );
}
