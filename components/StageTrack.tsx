import { STAGES } from "@/lib/volunteer";

export function StageTrack({ index }: { index: number }) {
  return (
    <ol className="grid grid-cols-6 gap-1.5">
      {STAGES.map((s, i) => (
        <li key={s.key}>
          <span className={`block h-1.5 rounded-full ${i < index ? "bg-ok" : i === index ? "bg-claret" : "bg-sunken"}`} />
          <span className={`mt-2 block text-[11.5px] leading-tight ${i === index ? "font-medium text-ink" : "text-muted"}`}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

