export const STAGES = [
  { key: "submitted", label: "Application received" },
  { key: "references", label: "References" },
  { key: "vulnerable_sector_check", label: "Vulnerable Sector Check" },
  { key: "training", label: "Safeguarding training" },
  { key: "introductory_period", label: "Introductory period" },
  { key: "active", label: "Serving" },
] as const;

/** Volunteer roles people sign up for in Mission Hub. Team roles apply on the website instead. */
export const ROLES = [
  "Prayer team",
  "Guest speaker",
  "Communications and content",
  "Partnerships and fundraising",
  "Events and hospitality",
  "General helper",
];
/** ?role= values used on anointedmission.ca/volunteer/ */
export const ROLE_SLUGS: Record<string, string> = {
  "prayer-team": "Prayer team",
  "guest-speaker": "Guest speaker",
  communications: "Communications and content",
  "partnerships-fundraising": "Partnerships and fundraising",
};

/** Team roles (website application, then invite). */
export const TEAM_POSITIONS: { name: string; role: "volunteer" | "instructor" | "staff" }[] = [
  { name: "AI and Machine Learning Instructor", role: "instructor" },
  { name: "Cybersecurity Instructor", role: "instructor" },
  { name: "Financial Literacy Instructor", role: "instructor" },
  { name: "Money Skills Co-facilitator", role: "instructor" },
  { name: "Career Launch Coach", role: "instructor" },
  { name: "Pre-teen Explorers Facilitator", role: "instructor" },
  { name: "Bible Study Group Leader", role: "instructor" },
  { name: "Youth Mentor", role: "volunteer" },
  { name: "Lab Assistant", role: "volunteer" },
  { name: "Finance and Operations Manager", role: "staff" },
  { name: "IT and Laptop Lab Technician", role: "staff" },
  { name: "Safeguarding Lead", role: "staff" },
];

export const DAYS = ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Saturdays", "Sundays", "Flexible"];
export const WHERE = ["In person in Etobicoke", "Online"];
export const HOURS = ["Under 5", "5 to 10", "11 to 20", "More than 20"];
export const HEARD = ["Church", "Friend or family", "Social media", "Eventbrite", "School or university", "Job or volunteer website", "Other"];
export const SCENARIO_Q = "A young person in your group tells you something that worries you about their safety at home. What do you do?";
export const TEAM_FORM_URL = "https://anointedmission.ca/volunteer/apply/";
