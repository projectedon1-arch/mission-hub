import { z } from "zod";
import { DAYS, HEARD, HOURS, ROLES, WHERE } from "./volunteer";

const ref = (n: 1 | 2) =>
  z.object({
    name: z.string().trim().min(2, `Add the name of reference ${n}`).max(120),
    relation: z.string().trim().min(2, `Add how you know reference ${n}`).max(120),
    email: z.string().trim().email(`Add a valid email for reference ${n}`),
    phone: z.string().trim().min(7, `Add a phone number for reference ${n}`).max(30),
  });

const Base = z.object({
  location: z.string().trim().min(2, "Tell us the city or area you live in").max(120),
  contact_pref: z.enum(["Email", "Phone call", "Text message"]),
  hours_per_month: z.enum(HOURS as [string, ...string[]]),
  skills: z.string().trim().min(10, "Tell us a little about your skills and experience").max(2000),
  youth_experience: z.enum(["yes", "no"], { errorMap: () => ({ message: "Tell us whether you have worked with young people" }) }),
  youth_detail: z.string().max(2000).optional(),
  scenario: z.string().trim().min(20, "Please answer the safeguarding question in a few sentences").max(2000),
  motivation: z.string().trim().min(10, "Tell us why you want to serve").max(2000),
  faith_fit: z.enum(["Yes", "I would like to talk about it"], { errorMap: () => ({ message: "Answer the question about our Christian faith" }) }),
  church: z.string().max(200).optional(),
  heard: z.enum(HEARD as [string, ...string[]]).optional().or(z.literal("")),
  record: z.enum(["no", "yes"], { errorMap: () => ({ message: "Answer the criminal record question" }) }),
  access_needs: z.string().max(1000).optional(),
  signature: z.string().trim().min(2, "Type your full name to sign"),
});

const DECLARATIONS = ["d_age", "d_checks", "d_policy", "d_privacy", "d_truth"];

/** Parses the volunteer application form into a row for volunteer_applications. Returns an error message or the row. */
export function parseVolunteerApplication(fd: FormData): { error: string } | { row: Record<string, unknown> } {
  const roles = fd.getAll("roles").map(String).filter((r) => ROLES.includes(r));
  if (roles.length === 0) return { error: "Choose at least one way to serve." };
  const days = fd.getAll("availability_days").map(String).filter((d) => DAYS.includes(d));
  if (days.length === 0) return { error: "Choose when you are available." };
  const where = fd.getAll("serve_where").map(String).filter((d) => WHERE.includes(d));
  if (where.length === 0) return { error: "Choose in person, online or both." };
  const p = Base.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const r1 = ref(1).safeParse({ name: fd.get("ref1_name"), relation: fd.get("ref1_relation"), email: fd.get("ref1_email"), phone: fd.get("ref1_phone") });
  if (!r1.success) return { error: r1.error.issues[0].message };
  const r2 = ref(2).safeParse({ name: fd.get("ref2_name"), relation: fd.get("ref2_relation"), email: fd.get("ref2_email"), phone: fd.get("ref2_phone") });
  if (!r2.success) return { error: r2.error.issues[0].message };
  if (DECLARATIONS.some((d) => fd.get(d) !== "on")) return { error: "Please confirm all five declarations." };
  const d = p.data;
  const refText = (r: z.infer<ReturnType<typeof ref>>) => `${r.name} (${r.relation}), ${r.email}, ${r.phone}`;
  return {
    row: {
      roles,
      availability: `${days.join(", ")} · ${where.join(" and ")} · ${d.hours_per_month} hours a month`,
      motivation: d.motivation,
      reference_1: refText(r1.data),
      reference_2: refText(r2.data),
      location: d.location,
      contact_pref: d.contact_pref,
      availability_days: days,
      serve_where: where,
      hours_per_month: d.hours_per_month,
      skills: d.skills,
      youth_experience: d.youth_experience === "yes",
      youth_detail: d.youth_detail || null,
      scenario: d.scenario,
      faith_fit: d.faith_fit,
      church: d.church || null,
      heard: d.heard || null,
      ref1: r1.data,
      ref2: r2.data,
      record_disclosed: d.record === "yes",
      access_needs: d.access_needs || null,
      signature: d.signature,
      declared_at: new Date().toISOString(),
    },
  };
}
