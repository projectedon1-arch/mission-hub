import Link from "next/link";
import { Brand } from "./Brand";
import type { Profile } from "@/lib/auth";
import { isInstructor, isStaff } from "@/lib/auth";

const ROLE_LABEL: Record<Profile["role"], string> = {
  learner: "Learner",
  parent: "Parent or guardian",
  volunteer: "Volunteer",
  instructor: "Instructor",
  staff: "Staff",
  admin: "Administrator",
};

export function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const links: { href: string; label: string }[] = [{ href: "/dashboard", label: "Home" }, { href: "/programs", label: "Programs" }];
  if (profile.role === "parent" || profile.role === "learner") links.push({ href: "/family", label: profile.role === "parent" ? "My family" : "My details" });
  if (profile.role === "volunteer" || profile.role === "learner" || profile.role === "parent") links.push({ href: "/volunteer", label: "Volunteer" });
  if (isInstructor(profile.role)) links.push({ href: "/log", label: "Activity log" });
  if (isInstructor(profile.role)) links.push({ href: "/cohorts", label: "Groups" });
  if (isStaff(profile.role)) links.push({ href: "/staff", label: "Staff" });

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <Brand small />
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-sm font-semibold">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full px-3 py-1.5 text-ink hover:bg-gold-light">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">
              {profile.full_name || "Signed in"} · {ROLE_LABEL[profile.role]}
            </span>
            <form action="/auth/sign-out" method="post">
              <button className="btn-line !px-4 !py-1.5">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
      <footer className="border-t border-line py-8 text-center text-xs text-muted">
        <a href="https://anointedmission.ca" className="underline">anointedmission.ca</a> ·{" "}
        <a href="https://anointedmission.ca/privacy/" className="underline">Privacy</a> ·{" "}
        <a href="https://anointedmission.ca/safeguarding/" className="underline">Safeguarding</a> ·{" "}
        <a href="mailto:info@anointedmission.ca" className="underline">info@anointedmission.ca</a>
      </footer>
    </div>
  );
}

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: React.ReactNode; lede?: string }) {
  return (
    <div className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>
      {lede && <p className="mt-3 max-w-2xl text-muted">{lede}</p>}
    </div>
  );
}

export function AuthFrame({ title, lede, children }: { title: string; lede?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <div className="card">
          <h1 className="text-3xl">{title}</h1>
          {lede && <p className="mt-2 text-sm text-muted">{lede}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          Need help? <a className="underline" href="mailto:info@anointedmission.ca">info@anointedmission.ca</a> · 647-741-5535
        </p>
      </div>
    </div>
  );
}
