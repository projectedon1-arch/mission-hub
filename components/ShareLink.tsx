"use client";
import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";

export function ShareLink({ path, message, subject }: { path: string; message?: string; subject?: string }) {
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const url = origin + path;
  const msg = `${message ?? "Hi, I'd like to join a free program at Anointed Mission. A parent or guardian needs to sign me up here:"} ${url}`;
  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <input readOnly value={url} className="input num text-[12.5px]" aria-label="Link for your parent or guardian" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn-secondary shrink-0" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} }}>
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="btn-primary" href={`sms:?&body=${encodeURIComponent(msg)}`}>Send by text</a>
        <a className="btn-secondary" href={`mailto:?subject=${encodeURIComponent(subject ?? "Please sign me up for Anointed Mission")}&body=${encodeURIComponent(msg)}`}>Send by email</a>
      </div>
    </div>
  );
}
