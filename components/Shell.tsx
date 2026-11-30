import Link from "next/link";
import { LogOut, Menu, Settings } from "lucide-react";
import { Wordmark } from "./Mark";
import { NavLinks, type NavGroup } from "./NavLinks";
import { Avatar } from "./ui";
import { createClient } from "@/lib/supabase/server";
import { isInstructor, isStaff, ROLE_LABEL, type Profile } from "@/lib/auth";

async function navFor(profile: Profile): Promise<NavGroup[]> {
  const groups: NavGroup[] = [{ items: [{ href: "/dashboard", label: "Home", icon: "LayoutGrid" }, { href: "/programs", label: "Programs", icon: "BookOpen" }] }];
  const mine: NavGroup = { label: "Mine", items: [] };
  if (profile.role === "parent") mine.items.push({ href: "/family", label: "Family and consent", icon: "Users" });
  if (profile.role === "learner") mine.items.push({ href: "/family", label: "My details", icon: "IdCard" });
  if (["learner", "parent", "volunteer"].includes(profile.role)) mine.items.push({ href: "/volunteer", label: "Volunteering", icon: "HandHeart" });
  if (mine.items.length) groups.push(mine);
  if (isInstructor(profile.role)) {
    groups.push({ label: "Teaching", items: [{ href: "/cohorts", label: "Groups and register", icon: "CalendarDays" }, { href: "/log", label: "Activity log", icon: "NotebookPen" }] });
  }
  if (isStaff(profile.role)) {
    const supabase = await createClient();
    const [{ count: pending }, { count: screening }] = await Promise.all([
      supabase.from("enrolments").select("id", { count: "exact", head: true }).eq("status", "requested"),
      supabase.from("volunteer_applications").select("id", { count: "exact", head: true }).not("stage", "in", "(active,declined,withdrawn)"),
    ]);
    groups.push({
      label: "Administration",
      items: [
        { href: "/staff/enrolments", label: "Enrolments", icon: "Inbox", count: pending ?? 0 },
        { href: "/staff/volunteers", label: "Screening", icon: "ShieldCheck", count: screening ?? 0 },
        { href: "/staff/people", label: "People and roles", icon: "Contact" },
        { href: "/staff", label: "Reports", icon: "ChartColumn" },
        { href: "/staff/audit", label: "Audit log", icon: "ScrollText" },
      ],
    });
  }
  return groups;
}

function UserBlock({ profile }: { profile: Profile }) {
  return (
    <div className="border-t border-line p-3">
      <div className="flex items-center gap-2.5 px-1.5 py-1">
        <Avatar name={profile.full_name} size={30} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-medium text-ink">{profile.full_name || "Your account"}</p>
          <p className="truncate text-[12px] text-muted">{ROLE_LABEL[profile.role]}</p>
        </div>
      </div>
      <div className="mt-2 flex gap-1">
        <Link href="/account" className="btn-ghost btn-sm flex-1 justify-start"><Settings size={15} strokeWidth={1.75} /> Account</Link>
        <form action="/auth/sign-out" method="post">
          <button className="btn-ghost btn-sm" title="Sign out" aria-label="Sign out"><LogOut size={15} strokeWidth={1.75} /></button>
        </form>
      </div>
    </div>
  );
}

export async function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const groups = await navFor(profile);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto", weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Sidebar, desktop */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <Link href="/dashboard"><Wordmark /></Link>
        </div>
        <div className="flex-1 overflow-y-auto px-2.5 py-4"><NavLinks groups={groups} /></div>
        <UserBlock profile={profile} />
      </aside>

      <div className="min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur lg:px-8">
          <details className="group relative lg:hidden">
            <summary className="btn-secondary btn-sm list-none [&::-webkit-details-marker]:hidden" aria-label="Open menu"><Menu size={16} /> Menu</summary>
            <div className="absolute left-0 top-11 z-30 w-[280px] rounded-[10px] border border-line bg-surface shadow-lg">
              <div className="max-h-[70vh] overflow-y-auto p-2.5"><NavLinks groups={groups} /></div>
              <UserBlock profile={profile} />
            </div>
          </details>
          <span className="lg:hidden"><Wordmark /></span>
          <p className="num hidden text-[12px] text-muted lg:block">{today}</p>
          <a href="https://anointedmission.ca" className="hidden text-[12.5px] text-muted hover:text-ink sm:block">anointedmission.ca ↗</a>
        </header>

        <main className="mx-auto max-w-[1180px] px-4 py-8 lg:px-8">{children}</main>

        <footer className="mx-auto flex max-w-[1180px] flex-wrap justify-between gap-2 px-4 pb-10 text-[12px] text-faint lg:px-8">
          <span>Anointed Mission · Not-for-profit corporation 1533130-7</span>
          <span className="flex gap-4">
            <a className="hover:text-ink" href="https://anointedmission.ca/safeguarding/">Safeguarding</a>
            <a className="hover:text-ink" href="https://anointedmission.ca/privacy/">Privacy</a>
            <a className="hover:text-ink" href="mailto:info@anointedmission.ca">Help</a>
          </span>
        </footer>
      </div>
    </div>
  );
}
