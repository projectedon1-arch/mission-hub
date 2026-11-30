import Link from "next/link";
import { Inbox } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Empty, EnrolmentBadge, Notice, PageHeader, fmtDate } from "@/components/ui";
import { ageFrom, requireProfile } from "@/lib/auth";
import { msg, type SP } from "@/lib/site";
import { decideEnrolment } from "../actions";

export const metadata = { title: "Enrolments" };
const FILTERS = ["requested", "approved", "waitlisted", "declined", "withdrawn", "all"] as const;
const LABEL: Record<string, string> = { requested: "Awaiting decision", approved: "Approved", waitlisted: "Waitlisted", declined: "Declined", withdrawn: "Withdrawn", all: "All" };

export default async function Enrolments({ searchParams }: { searchParams: SP }) {
  const { supabase, profile } = await requireProfile({ roles: ["staff", "admin"] });
  const { ok, error } = await msg(searchParams);
  const sp = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(String(sp.status)) ? String(sp.status) : "requested";
  let q = supabase
    .from("enrolments")
    .select("id, status, created_at, decided_at, note, participants(full_name, date_of_birth, support_needs, is_self, profiles(full_name, phone)), cohorts(name, programs(title))")
    .order("created_at", { ascending: filter === "requested" });
  if (filter !== "all") q = q.eq("status", filter);
  const [{ data }, { data: counts }] = await Promise.all([q, supabase.from("enrolments").select("status")]);
  const n = (k: string) => (k === "all" ? (counts ?? []).length : (counts ?? []).filter((c: any) => c.status === k).length);
  const back = `/staff/enrolments?status=${filter}`;

  return (
    <Shell profile={profile}>
      <PageHeader kicker="Administration" title="Enrolments" description="Every request from a family comes here. Consent and age rules are already checked by the database before a request can be made." />
      <Notice ok={ok} error={error} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f} href={`/staff/enrolments?status=${f}`} className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12.5px] ${filter === f ? "border-ink bg-ink text-white" : "border-line-2 bg-surface text-ink-2 hover:bg-sunken"}`}>
            {LABEL[f]} <span className={`num text-[11px] ${filter === f ? "text-white/60" : "text-faint"}`}>{n(f)}</span>
          </Link>
        ))}
      </div>
      <section className="panel overflow-x-auto">
        {(data ?? []).length === 0 ? (
          <Empty icon={Inbox} title={filter === "requested" ? "No requests waiting" : "Nothing here"}>{filter === "requested" ? "New requests from families will appear here." : undefined}</Empty>
        ) : (
          <table className="tbl">
            <thead><tr><th>Participant</th><th>Program and group</th><th>Account holder</th><th>Requested</th><th>Status</th><th className="text-right">Decision</th></tr></thead>
            <tbody>
              {(data as any[]).map((e) => (
                <tr key={e.id}>
                  <td>
                    <span className="font-medium text-ink">{e.participants?.full_name}</span>
                    <span className="num ml-2 text-[12px] text-muted">{e.participants && ageFrom(e.participants.date_of_birth)}y</span>
                    {e.participants?.support_needs && <div className="mt-0.5 max-w-[240px] truncate text-[12px] text-warn" title={e.participants.support_needs}>Support: {e.participants.support_needs}</div>}
                  </td>
                  <td>{e.cohorts?.programs?.title}<div className="text-[12px] text-muted">{e.cohorts?.name}</div></td>
                  <td>{e.participants?.profiles?.full_name}<div className="num text-[12px] text-muted">{e.participants?.profiles?.phone ?? ""}</div></td>
                  <td className="num text-[12.5px]">{fmtDate(e.created_at)}</td>
                  <td><EnrolmentBadge status={e.status} /></td>
                  <td>
                    <form action={decideEnrolment} className="flex items-center justify-end gap-1.5">
                      <input type="hidden" name="id" value={e.id} /><input type="hidden" name="back" value={back} />
                      <input name="note" placeholder="Note" defaultValue={e.note ?? ""} className="input !h-8 !w-32 text-[12.5px]" aria-label="Note" />
                      <select name="status" defaultValue={e.status === "requested" ? "approved" : e.status} className="input !h-8 !w-auto text-[12.5px]" aria-label="Decision">
                        <option value="approved">Approve</option><option value="waitlisted">Waitlist</option><option value="declined">Decline</option><option value="withdrawn">Withdraw</option>
                      </select>
                      <button className="btn-primary btn-sm">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Shell>
  );
}
