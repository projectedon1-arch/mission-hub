export function Notice({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`mb-6 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-300 bg-red-50 text-red-900" : "border-olive/30 bg-[#EEF3EA] text-olive"}`}
    >
      {error ?? ok}
    </div>
  );
}
