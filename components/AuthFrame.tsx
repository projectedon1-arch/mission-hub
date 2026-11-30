import { Wordmark } from "./Mark";

const PRINCIPLES = [
  ["01", "Consent first", "A parent or guardian approves every sign-up for anyone under 18."],
  ["02", "Two screened adults", "Every leader is referenced, checked and trained before serving."],
  ["03", "Private, never sold", "Your family's information is used only to run our programs."],
];

export function AuthFrame({ title, lede, children, footer }: { title: string; lede?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <Wordmark inverted />
        <div className="max-w-md">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/50">Members' portal</p>
          <p className="mt-4 text-[26px] font-medium leading-[1.25] tracking-[-0.015em]">
            Programs, families, volunteers and teaching, kept in one careful record.
          </p>
          <ul className="mt-10 space-y-5 border-t border-white/12 pt-8">
            {PRINCIPLES.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[32px_1fr] gap-3">
                <span className="font-mono text-[12px] text-white/40">{n}</span>
                <span><span className="block text-[14px] font-medium">{t}</span><span className="mt-0.5 block text-[13px] text-white/60">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-[11px] text-white/35">Anointed Mission · 1780 Albion Rd, Etobicoke, Ontario</p>
        <svg aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] text-white/[0.04]" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="1"/><circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" strokeWidth="1"/><circle cx="50" cy="50" r="24" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
      </aside>

      <main className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="mb-10 lg:hidden"><Wordmark /></div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{title}</h1>
          {lede && <p className="mt-2 text-[13.5px] text-muted">{lede}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-[13px] text-muted">{footer}</div>}
          <p className="mt-10 text-[12px] text-faint">Need help? <a className="underline underline-offset-2 hover:text-ink" href="mailto:info@anointedmission.ca">info@anointedmission.ca</a> · 647-741-5535</p>
        </div>
      </main>
    </div>
  );
}
