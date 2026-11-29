export function Brand({ small = false }: { small?: boolean }) {
  return (
    <a href="/dashboard" className="flex items-center gap-2.5 no-underline">
      <span
        aria-hidden
        className={`grid place-items-center rounded-full bg-ink font-serif text-gold ${small ? "h-8 w-8 text-base" : "h-10 w-10 text-lg"}`}
      >
        A
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-lg text-ink">Anointed Mission</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-dark">Mission Hub</span>
      </span>
    </a>
  );
}
