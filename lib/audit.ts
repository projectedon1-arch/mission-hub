const NOUN: Record<string, string> = {
  enrolments: "an enrolment", participants: "a participant", consents: "a consent record", attendance: "attendance",
  volunteer_applications: "a volunteer application", activity_logs: "an activity log", profiles: "a role",
};
export function describe(action: string, table: string) {
  const verb = action === "insert" ? "added" : action === "update" ? "updated" : "removed";
  return `${verb} ${NOUN[table] ?? table}`;
}

