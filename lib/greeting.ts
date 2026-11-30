export function greeting() {
  const h = Number(new Date().toLocaleString("en-CA", { timeZone: "America/Toronto", hour: "numeric", hour12: false }));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
export function torontoToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
}
export function mondayOf(d = new Date()) {
  const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day);
  return x.toISOString().slice(0, 10);
}
