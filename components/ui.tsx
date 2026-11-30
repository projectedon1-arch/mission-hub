import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CircleAlert, CircleCheck } from "lucide-react";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  crumbs,
}: {
  kicker?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
            {crumbs.map((c) => (
              <span key={c.href} className="flex items-center gap-1.5">
                <Link href={c.href} className="hover:text-ink">{c.label}</Link>
                <span aria-hidden className="text-faint">/</span>
              </span>
            ))}
          </nav>
        )}
        {kicker && <p className="kicker mb-1.5">{kicker}</p>}
        <h1 className="h1">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13.5px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
  bodyClass = "panel-body",
  id,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClass?: string;
  id?: string;
}) {
  return (
    <section className={`panel ${className}`} id={id}>
      {title && (
        <div className="panel-head">
          <h2 className="panel-title">{title}</h2>
          {action}
        </div>
      )}
      <div className={`overflow-x-auto ${bodyClass}`}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, href }: { label: string; value: React.ReactNode; sub?: React.ReactNode; href?: string }) {
  const inner = (
    <>
      <p className="kicker">{label}</p>
      <p className="num mt-2 text-[28px] font-medium leading-none text-ink">{value}</p>
      {sub && <p className="mt-2 text-[12.5px] text-muted">{sub}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="panel block p-5 transition-colors hover:border-line-2">{inner}</Link>
  ) : (
    <div className="panel p-5">{inner}</div>
  );
}

const TONE: Record<string, string> = {
  neutral: "bg-sunken text-ink-2",
  info: "bg-info-wash text-info",
  ok: "bg-ok-wash text-ok",
  warn: "bg-warn-wash text-warn",
  bad: "bg-bad-wash text-bad",
  claret: "bg-claret-wash text-claret",
};

export function Badge({ tone = "neutral", children, dot = true }: { tone?: keyof typeof TONE; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[12px] font-medium ${TONE[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

const ENROL: Record<string, [keyof typeof TONE, string]> = {
  requested: ["info", "Requested"],
  approved: ["ok", "Approved"],
  waitlisted: ["warn", "Waitlisted"],
  withdrawn: ["neutral", "Withdrawn"],
  declined: ["bad", "Declined"],
};
export function EnrolmentBadge({ status }: { status: string }) {
  const [tone, label] = ENROL[status] ?? ["neutral", status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-paper text-muted">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-[13.5px] font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[13px] text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Notice({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`mb-6 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-[13px] ${
        error ? "border-bad/25 bg-bad-wash text-bad" : "border-ok/25 bg-ok-wash text-ok"
      }`}
    >
      {error ? <CircleAlert size={16} className="mt-px shrink-0" /> : <CircleCheck size={16} className="mt-px shrink-0" />}
      <span>{error ?? ok}</span>
    </div>
  );
}

export function Field({ label, htmlFor, hint, children, className = "" }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const initials = (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join("");
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full border border-line-2 bg-paper font-mono text-[11px] font-medium text-ink-2"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}

export function KeyValue({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,140px)_1fr] gap-x-4 gap-y-2.5 text-[13px]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* Dates, rendered in Toronto time */
const TZ = "America/Toronto";
export const fmtDate = (d: string | Date) =>
  new Date(typeof d === "string" && d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("en-CA", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
export const fmtDay = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (d: string | Date) =>
  new Date(d).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
