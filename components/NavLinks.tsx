"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, ChartColumn, Contact, HandHeart, IdCard, Inbox, LayoutGrid, NotebookPen, ScrollText, ShieldCheck, Users, type LucideIcon } from "lucide-react";

const ICONS = { BookOpen, CalendarDays, ChartColumn, Contact, HandHeart, IdCard, Inbox, LayoutGrid, NotebookPen, ScrollText, ShieldCheck, Users } satisfies Record<string, LucideIcon>;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; count?: number };
export type NavGroup = { label?: string; items: NavItem[] };

export function NavLinks({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/dashboard" ? path === href : href === "/staff" ? path === "/staff" : path === href || path.startsWith(href + "/");
  return (
    <nav aria-label="Main" className="space-y-5">
      {groups.map((g, i) => (
        <div key={i}>
          {g.label && <p className="kicker mb-1.5 px-2.5 !text-[10px]">{g.label}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = ICONS[it.icon];
              return (
                <li key={it.href}>
                  <Link href={it.href} className="nav-link" aria-current={active(it.href) ? "page" : undefined}>
                    <Icon size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
                    <span className="flex-1 truncate">{it.label}</span>
                    {!!it.count && <span className="num rounded bg-claret px-1.5 text-[11px] leading-[18px] text-white">{it.count}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
