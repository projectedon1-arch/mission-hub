// The Anointed Mission mark (oil drop within a circle), drawn in the current text colour.
export function Mark({ className = "h-7 w-7", knockout = "#FFFFFF" }: { className?: string; knockout?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="51" r="44.5" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="50" cy="51" r="39" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1" />
      <path d="M50,1.3 Q50,6.5 55.2,6.5 Q50,6.5 50,11.7 Q50,6.5 44.8,6.5 Q50,6.5 50,1.3 Z" fill="currentColor" />
      <path d="M73,19.4 Q73,22 75.6,22 Q73,22 73,24.6 Q73,22 70.4,22 Q73,22 73,19.4 Z" fill="currentColor" />
      <path d="M50,19 C47,24 32,43 32,60 A18,18 0 0 0 68,60 C68,43 53,24 50,19 Z" fill="currentColor" />
      <path d="M39.5,58 C39.5,51 42,46 44.5,42.5" fill="none" stroke={knockout} strokeOpacity=".9" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Mark className={`h-7 w-7 ${inverted ? "text-white" : "text-ink"}`} knockout={inverted ? "#15181D" : "#FFFFFF"} />
      <span className="leading-none">
        <span className={`block text-[13.5px] font-semibold tracking-[-0.01em] ${inverted ? "text-white" : "text-ink"}`}>Anointed Mission</span>
        <span className={`mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] ${inverted ? "text-white/55" : "text-muted"}`}>Mission Hub</span>
      </span>
    </span>
  );
}
