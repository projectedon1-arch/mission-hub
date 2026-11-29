export const STAGES = [
  { key: "submitted", label: "Application received" },
  { key: "references", label: "References" },
  { key: "vulnerable_sector_check", label: "Vulnerable Sector Check" },
  { key: "training", label: "Safeguarding training" },
  { key: "introductory_period", label: "Introductory period" },
  { key: "active", label: "Serving" },
] as const;
export const ROLES = ["Mentor", "Program helper", "Technology instructor", "Bible study helper", "Events and hospitality", "Administration"];
