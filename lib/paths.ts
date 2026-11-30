import { Baby, GraduationCap, HandHeart, UserRound, type LucideIcon } from "lucide-react";

export type JoinPath = "parent" | "learner" | "volunteer" | "youth" | "team";

export const PATHS: { key: JoinPath; title: string; detail: string; icon: LucideIcon }[] = [
  { key: "parent", title: "Parent or guardian", detail: "Sign up a young person aged 10 to 17, give consent and choose programs.", icon: UserRound },
  { key: "learner", title: "I'm 18 to 25", detail: "Join a program yourself.", icon: GraduationCap },
  { key: "volunteer", title: "Volunteer", detail: "Prayer team, guest speaking, communications, fundraising or events. Screening comes first.", icon: HandHeart },
  { key: "youth", title: "I'm 10 to 17", detail: "A parent or guardian signs you up. We'll help you ask them.", icon: Baby },
];

export const SELF_PATHS = ["parent", "learner", "volunteer"] as const;
export const isSelfPath = (p: unknown): p is (typeof SELF_PATHS)[number] => SELF_PATHS.includes(p as never);
