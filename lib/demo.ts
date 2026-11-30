// Local preview only. Active only when AM_DEMO=1 is set on a developer machine; never set it on Vercel.
// Returns realistic sample records so every screen can be reviewed without touching real data.
import { cookies } from "next/headers";

const d = (days: number, h = 10, m = 0) => {
  const x = new Date(); x.setUTCDate(x.getUTCDate() + days); x.setUTCHours(h + 5, m, 0, 0); return x.toISOString();
};
const day = (days: number) => d(days).slice(0, 10);
const monday = (weeksAgo: number) => {
  const x = new Date(); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k - weeksAgo * 7); return x.toISOString().slice(0, 10);
};

const P = {
  admin: { id: "u-admin", full_name: "Oluwaseun Adebayo", phone: "647-555-0101", role: "admin", onboarded: true, created_at: day(-60) },
  instructor: { id: "u-inst", full_name: "Toyin Adereti", phone: "647-555-0102", role: "instructor", onboarded: true, created_at: day(-40) },
  parent: { id: "u-par", full_name: "Grace Okafor", phone: "416-555-0144", role: "parent", onboarded: true, created_at: day(-20) },
  volunteer: { id: "u-vol", full_name: "Daniel Mensah", phone: "905-555-0188", role: "volunteer", onboarded: true, created_at: day(-12) },
  learner: { id: "u-lrn", full_name: "Samuel Eze", phone: null, role: "learner", onboarded: true, created_at: day(-9) },
};
const extraPeople = [
  { id: "u-p2", full_name: "Ruth Bello", phone: "416-555-0170", role: "parent", created_at: day(-15) },
  { id: "u-p3", full_name: "Michael Chen", phone: "647-555-0133", role: "parent", created_at: day(-8) },
  { id: "u-v2", full_name: "Esther Williams", phone: "905-555-0121", role: "volunteer", created_at: day(-30) },
  { id: "u-v3", full_name: "Joshua Brown", phone: "416-555-0199", role: "volunteer", created_at: day(-5) },
  { id: "u-s1", full_name: "Funmi Ade", phone: "647-555-0177", role: "staff", created_at: day(-50) },
];

const programs = [
  ["bible-study", "Bible Study", "Small groups by age where you open God's Word together, ask real questions and pray for one another.", 10, 25],
  ["ai-machine-learning", "AI & Machine Learning", "A four-stage pathway from first programming lessons to applied projects and a portfolio.", 10, 25],
  ["cybersecurity", "Cybersecurity", "A four-stage pathway in networks, Linux and security, practised only in isolated labs.", 10, 25],
  ["digital-design", "Digital Design & Content", "Design, video and content skills for the digital world.", 10, 25],
  ["career-launch", "Career Launch", "Four-week cohorts: résumé and interview preparation, job shadowing and support for a first job or a place in college or university.", 16, 25],
  ["money-skills", "Money Skills", "Practical financial literacy: budgeting, saving, banking, credit and planning ahead.", 10, 25],
  ["mentorship", "Mentorship", "One-to-one mentoring by a screened adult volunteer for at least six months.", 10, 25],
  ["pre-teen-explorers", "Pre-teen Explorers", "Saturday sessions that introduce technology, faith and life skills.", 10, 12],
].map(([slug, title, summary, age_min, age_max], i) => ({ id: `p${i}`, slug, title, summary, age_min, age_max, active: true, sort: i }));

const cohorts = [
  { id: "c1", program_id: "p5", name: "Winter 2027 · Ages 13 to 17", age_min: 13, age_max: 17, schedule_note: "Saturdays, 10:00 am", location: "1780 Albion Rd", starts_on: day(-21), ends_on: day(60), open_for_requests: true, created_at: day(-30) },
  { id: "c2", program_id: "p1", name: "Foundations · Ages 13 to 17", age_min: 13, age_max: 17, schedule_note: "Saturdays, 1:00 pm", location: "1780 Albion Rd", starts_on: day(-14), ends_on: day(70), open_for_requests: true, created_at: day(-25) },
  { id: "c3", program_id: "p0", name: "Sunday youth study", schedule_note: "Sundays, 6:00 pm", location: "1780 Albion Rd and online", starts_on: day(-40), ends_on: null, open_for_requests: true, created_at: day(-45) },
  { id: "c4", program_id: "p7", name: "Explorers · Spring", schedule_note: "Saturdays, 11:00 am", location: "1780 Albion Rd", starts_on: day(30), ends_on: day(90), open_for_requests: false, created_at: day(-3) },
];
const progOf = (cid: any) => programs.find((p) => p.id === cohorts.find((c) => c.id === cid)!.program_id)!;

const participants = [
  { id: "k1", account_id: "u-par", full_name: "Daniel Okafor", date_of_birth: "2012-03-14", is_self: false, support_needs: null, created_at: day(-19) },
  { id: "k2", account_id: "u-par", full_name: "Abigail Okafor", date_of_birth: "2014-09-02", is_self: false, support_needs: "Prefers to sit near the front; mild hearing loss.", created_at: day(-19) },
  { id: "k3", account_id: "u-p2", full_name: "Tobi Bello", date_of_birth: "2011-06-21", is_self: false, support_needs: null, created_at: day(-14) },
  { id: "k4", account_id: "u-p3", full_name: "Ethan Chen", date_of_birth: "2010-01-30", is_self: false, support_needs: null, created_at: day(-7) },
  { id: "k5", account_id: "u-lrn", full_name: "Samuel Eze", date_of_birth: "2005-11-11", is_self: true, support_needs: null, created_at: day(-9) },
  { id: "k6", account_id: "u-p2", full_name: "Hannah Bello", date_of_birth: "2009-04-04", is_self: false, support_needs: null, created_at: day(-14) },
];
const ownerOf = (pid: any) => [P.parent, P.learner, ...extraPeople].find((u) => u.id === participants.find((p) => p.id === pid)!.account_id)!;

const consents = participants.filter((p) => !p.is_self).map((p, i) => ({
  id: `cs${i}`, participant_id: p.id, guardian_id: p.account_id, relationship: i % 2 ? "Father" : "Mother", emergency_contact: "Peter Okafor, 416-555-0145",
  consent_version: "2026-11", photo_consent: i % 2 === 0, revoked_at: null, created_at: p.created_at,
}));

const enrolments = [
  ["e1", "k1", "c1", "approved", -18], ["e2", "k2", "c1", "approved", -18], ["e3", "k3", "c1", "approved", -13], ["e4", "k6", "c2", "approved", -13],
  ["e5", "k4", "c2", "requested", -2], ["e6", "k5", "c3", "requested", -1], ["e7", "k1", "c2", "requested", -1], ["e8", "k3", "c3", "waitlisted", -6],
].map(([id, participant_id, cohort_id, status, ago]) => ({ id, participant_id, cohort_id, status, created_at: d(ago as number, 14), decided_at: null, note: null }));

const sessions = [
  ["s1", "c1", -21, "Needs and wants"], ["s2", "c1", -14, "Building a first budget"], ["s3", "c1", -7, "Banking in Canada"], ["s4", "c1", 0.2, "Saving goals"], ["s5", "c1", 7, "Credit, simply explained"],
  ["s6", "c2", -14, "What is a model?"], ["s7", "c2", -7, "Python basics"], ["s8", "c2", 1, "Data and fairness"],
  ["s9", "c3", 2, "The book of Ruth"],
].map(([id, cohort_id, days, topic], i) => ({
  id, cohort_id, starts_at: d(days as number, cohort_id === "c3" ? 18 : 10), topic,
  lead_id: "u-inst", second_adult_id: i === 7 ? null : i % 2 ? "u-v2" : "u-s1",
}));
const attendance = [
  ["s1", "k1", true], ["s1", "k2", true], ["s1", "k3", false], ["s2", "k1", true], ["s2", "k2", true], ["s2", "k3", true],
  ["s3", "k1", true], ["s3", "k2", false], ["s3", "k3", true], ["s6", "k6", true], ["s7", "k6", true],
].map(([session_id, participant_id, present]) => ({ session_id, participant_id, present }));

const vols = [
  ["v1", "u-vol", "references", ["Mentor", "Program helper"], false, false, false],
  ["v2", "u-v2", "active", ["Technology instructor"], true, true, true],
  ["v3", "u-v3", "submitted", ["Events and hospitality"], false, false, false],
  ["v4", "u-p2", "vulnerable_sector_check", ["Bible study helper"], true, false, false],
  ["v5", "u-p3", "training", ["Mentor"], true, true, false],
].map(([id, user_id, stage, roles, r, v, t], i) => ({
  id, user_id, stage, roles, references_checked: r, vsc_cleared: v, training_completed: t, vsc_date: v ? day(-20) : null, introductory_ends_on: null,
  availability: "Saturday mornings and one weekday evening", motivation: "I want to give young people in Etobicoke the start I was given.",
  reference_1: "Pastor James Ade, pastor, 416-555-0111", reference_2: "Mary Lin, former manager, mary@example.com", staff_notes: null,
  created_at: day(-30 + i * 5), updated_at: day(-10 + i * 2),
}));

const logs = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10].map((w, i) => ({
  id: `l${i}`, user_id: "u-inst", week_of: monday(w), hours: [6, 7.5, 6, 8, 5.5, 7, 6.5, 4, 6, 5][i], sessions_led: [2, 3, 2, 3, 2, 3, 2, 1, 2, 2][i],
  participants_reached: [14, 19, 13, 21, 12, 18, 15, 7, 12, 11][i], topics: ["Saving goals; Python basics", "Banking in Canada; What is a model?", "Budgeting; Sunday study", "Needs and wants; group planning", "Credit; Ruth 1", "Bible study; career prep", "Budget review", "Planning week", "Intro session", "Orientation"][i], notes: null, created_at: d(-w * 7),
}));

const audit = [
  ["update", "enrolments", 0.0, "u-admin"], ["insert", "enrolments", -0.1, "u-p3"], ["update", "volunteer_applications", -0.3, "u-s1"], ["insert", "attendance", -1, "u-inst"],
  ["insert", "consents", -2, "u-par"], ["insert", "participants", -2, "u-par"], ["update", "profiles", -3, "u-admin"], ["insert", "activity_logs", -3, "u-inst"],
].map(([action, table_name, ago, actor], i) => ({ id: i + 1, action, table_name, row_id: `a1b2c3d4-${i}`, at: d(ago as number, 9 + i), actor }));

function personById(id: any) {
  return Object.values(P).find((p) => p.id === id) ?? extraPeople.find((p) => p.id === id);
}

/* Join helpers that mirror the select() shapes the pages use */
function shape(table: string, me: any): any[] {
  switch (table) {
    case "profiles": return [me, ...Object.values(P), ...extraPeople];
    case "program_interests": return [];
    case "team_invites": return [{ email: "ngozi@example.com", full_name: "Ngozi Eke", role: "instructor", created_at: day(-1), accepted_at: null }];
    case "programs": return programs.map((p) => ({ ...p, cohorts: cohorts.filter((c) => c.program_id === p.id) }));
    case "cohorts": return cohorts.map((c) => ({
      ...c, programs: progOf(c.id), enrolments: enrolments.filter((e) => e.cohort_id === c.id), sessions: sessions.filter((s) => s.cohort_id === c.id),
    }));
    case "participants": return participants.map((p) => ({ ...p, consents: consents.filter((c) => c.participant_id === p.id), profiles: ownerOf(p.id) }));
    case "enrolments": return enrolments.map((e) => {
      const p = participants.find((x) => x.id === e.participant_id)!;
      const c = cohorts.find((x) => x.id === e.cohort_id)!;
      return { ...e, participants: { ...p, profiles: ownerOf(p.id) }, cohorts: { ...c, programs: progOf(c.id) } };
    });
    case "sessions": return sessions.map((s) => ({ ...s, cohorts: { ...cohorts.find((c) => c.id === s.cohort_id)!, programs: progOf(s.cohort_id) }, attendance: attendance.filter((a) => a.session_id === s.id) }));
    case "attendance": return attendance;
    case "consents": return consents;
    case "volunteer_applications": return vols.map((v) => ({ ...v, profiles: personById(v.user_id) }));
    case "activity_logs": return logs.map((l) => ({ ...l, profiles: P.instructor }));
    case "audit_log": return audit.map((a) => ({ ...a, profiles: personById(a.actor) }));
    default: return [];
  }
}

type Filter = (row: any) => boolean;
const get = (row: any, path: string) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), row);

function builder(table: string, me: any) {
  const filters: Filter[] = [];
  let single = false, maybe = false, head = false, limit: number | null = null, range: [number, number] | null = null;
  let order: [string, boolean] | null = null;
  const api: any = {
    select: (_s?: string, opts?: { head?: boolean }) => { if (opts?.head) head = true; return api; },
    eq: (k: string, v: any) => {
      if (table === "profiles" && k === "id") { filters.push((r) => r.id === v); return api; }
      if (k === "user_id" || k === "account_id" || k === "participants.account_id") { filters.push((r) => get(r, k) === v); return api; }
      filters.push((r) => get(r, k) === undefined || get(r, k) === v); return api;
    },
    in: (k: string, v: any[]) => { filters.push((r) => v.includes(get(r, k))); return api; },
    not: (k: string, _op: string, v: string) => { const list = v.replace(/[()]/g, "").split(","); filters.push((r) => !list.includes(get(r, k))); return api; },
    gte: (k: string, v: any) => { filters.push((r) => get(r, k) >= v); return api; },
    lte: (k: string, v: any) => { filters.push((r) => get(r, k) <= v); return api; },
    is: () => api, ilike: (k: string, v: string) => { const n = v.replace(/%/g, "").toLowerCase(); filters.push((r) => String(get(r, k)).toLowerCase().includes(n)); return api; },
    or: (expr: string) => { const id = expr.split("eq.")[1]?.split(",")[0]; filters.push((r) => r.lead_id === id || r.second_adult_id === id); return api; },
    order: (k: string, o?: { ascending?: boolean }) => { order = [k, o?.ascending !== false]; return api; },
    limit: (n: number) => { limit = n; return api; },
    range: (a: number, b: number) => { range = [a, b]; return api; },
    single: () => { single = true; return api; },
    maybeSingle: () => { maybe = true; return api; },
    insert: () => mutation(), update: () => mutation(), upsert: () => mutation(),
    then: (res: any, rej: any) => {
      try {
        let rows = shape(table, me).filter((r) => filters.every((f) => f(r)));
        if (order) { const [k, asc] = order; rows = rows.slice().sort((a, b) => (get(a, k) > get(b, k) ? 1 : -1) * (asc ? 1 : -1)); }
        const count = rows.length;
        if (range) rows = rows.slice(range[0], range[1] + 1);
        if (limit !== null) rows = rows.slice(0, limit);
        const data = head ? null : single || maybe ? rows[0] ?? null : rows;
        return Promise.resolve({ data, count, error: null }).then(res, rej);
      } catch (e) { return Promise.reject(e).then(res, rej); }
    },
  };
  function mutation() {
    const m: any = { eq: () => m, select: () => m, single: () => m, then: (res: any) => Promise.resolve({ data: { id: "demo" }, error: null }).then(res) };
    return m;
  }
  return api;
}

export async function demoClient() {
  const jar = await cookies();
  const role = (jar.get("am_demo_role")?.value ?? "admin") as keyof typeof P;
  const fresh = jar.get("am_demo_new")?.value;
  const me: any = fresh
    ? { id: fresh === "parent" ? "u-par" : fresh === "learner" ? "u-lrn" : "u-new", full_name: "Grace Okafor", phone: null, role: fresh === "team" ? "instructor" : "learner", onboarded: false, created_at: day(0) }
    : P[role] ?? P.admin;
  if (fresh) (P as any).fresh = me;
  return {
    auth: {
      getUser: async () => ({ data: { user: { id: me.id, email: `${(me.full_name || "new").split(" ")[0].toLowerCase()}@example.com`, user_metadata: { requested_role: fresh } } }, error: null }),
      updateUser: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
    },
    from: (table: string) => builder(table, me),
  } as any;
}
