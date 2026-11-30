import { headers } from "next/headers";

// Use the address the visitor is actually on, so email links always come back to the same site.
// Supabase only accepts redirect addresses on its allow list, so this cannot be abused.
export async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
export type SP = Promise<Record<string, string | string[] | undefined>>;
export async function msg(sp: SP) {
  const p = await sp;
  const one = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : undefined);
  return { ok: one("ok"), error: one("error"), next: one("next") };
}
export function safeNext(n?: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
}
