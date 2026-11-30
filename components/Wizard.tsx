import Link from "next/link";
import { Check } from "lucide-react";
import { Wordmark } from "./Mark";

export function Wizard({
  steps,
  current,
  title,
  lede,
  children,
}: {
  steps: string[];
  current: number; // 0-based
  title: string;
  lede?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Wordmark />
          <form action="/auth/sign-out" method="post"><button className="text-[12.5px] text-muted hover:text-ink">Save and exit</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        {steps.length > 1 && (
          <ol className="mb-8 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0,1fr))` }} aria-label="Progress">
            {steps.map((s, i) => (
              <li key={s} aria-current={i === current ? "step" : undefined}>
                <span className={`block h-1 rounded-full ${i < current ? "bg-ok" : i === current ? "bg-claret" : "bg-line"}`} />
                <span className={`mt-2 flex items-center gap-1.5 text-[12px] ${i === current ? "font-medium text-ink" : "text-muted"}`}>
                  {i < current ? <Check size={12} className="text-ok" /> : <span className="num text-faint">{i + 1}</span>}
                  <span className="truncate">{s}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{title}</h1>
        {lede && <p className="mt-2 max-w-xl text-[13.5px] text-muted">{lede}</p>}
        <div className="mt-8">{children}</div>
        <p className="mt-12 text-[12px] text-faint">
          Questions? <a className="underline underline-offset-2 hover:text-ink" href="mailto:info@anointedmission.ca">info@anointedmission.ca</a> · 647-741-5535 ·{" "}
          <Link className="underline underline-offset-2 hover:text-ink" href="https://anointedmission.ca/privacy/">Privacy</Link>
        </p>
      </main>
    </div>
  );
}
