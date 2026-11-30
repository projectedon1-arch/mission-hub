import Link from "next/link";
import { ArrowRight, CalendarCheck, CircleCheck, PhoneCall, ShieldCheck } from "lucide-react";
import { Wizard } from "@/components/Wizard";
import { isInstructor, requireProfile } from "@/lib/auth";

export const metadata = { title: "You're all set" };

export default async function Welcome() {
  const { supabase, profile, user } = await requireProfile();
  const [{ count: requests }, { count: interests }] = await Promise.all([
    supabase.from("enrolments").select("id, participants!inner(account_id)", { count: "exact", head: true }).eq("participants.account_id", user.id),
    supabase.from("program_interests").select("participant_id, participants!inner(account_id)", { count: "exact", head: true }).eq("participants.account_id", user.id),
  ]);
  const first = profile.full_name.split(" ")[0] || "there";

  const next: { icon: typeof PhoneCall; title: string; text: string }[] =
    profile.role === "volunteer"
      ? [
          { icon: PhoneCall, title: "We contact your references", text: "Our team reaches out to the two people you named." },
          { icon: ShieldCheck, title: "Vulnerable Sector Check and training", text: "We'll guide you through the police check and our safeguarding training." },
          { icon: CalendarCheck, title: "Start serving", text: "You begin with an introductory period alongside an experienced leader. Track each step under Volunteering." },
        ]
      : isInstructor(profile.role)
        ? [
            { icon: CalendarCheck, title: "Your groups", text: "Open Groups and register to see your sessions and take attendance." },
            { icon: CircleCheck, title: "Weekly log", text: "Record your hours and topics each week under Activity log." },
          ]
        : [
            { icon: PhoneCall, title: "We'll call to welcome you", text: "Someone from our team will call you to say hello and answer any questions." },
            { icon: CircleCheck, title: "We confirm each place", text: "You'll see each request move from Requested to Approved on your home page." },
            { icon: CalendarCheck, title: "Sessions appear on your home page", text: "Once a place is approved, upcoming sessions show up there." },
          ];

  return (
    <Wizard steps={[]} current={0} title={`You're all set, ${first}`}
      lede={profile.role === "volunteer" ? "Your application is in. Thank you for offering to serve." : isInstructor(profile.role) ? "Your account is ready." : `We've received ${requests ?? 0} place request${requests === 1 ? "" : "s"}${interests ? ` and ${interests} program interest${interests === 1 ? "" : "s"}` : ""}.`}>
      <ol className="panel">
        {next.map((n, i) => (
          <li key={i} className="flex gap-3.5 border-b border-line px-5 py-4 last:border-b-0">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-paper text-ink-2"><n.icon size={16} strokeWidth={1.75} /></span>
            <span><span className="block text-[13.5px] font-medium text-ink">{n.title}</span><span className="mt-0.5 block text-[12.5px] text-muted">{n.text}</span></span>
          </li>
        ))}
      </ol>
      <Link href="/dashboard" className="btn-primary mt-6">Go to Mission Hub <ArrowRight size={15} /></Link>
    </Wizard>
  );
}
