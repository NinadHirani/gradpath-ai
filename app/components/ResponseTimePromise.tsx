import React from "react";

export default function ResponseTimePromise() {
  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] border border-[rgba(130,81,238,0.2)] shadow-xs">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8251ee] opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#8251ee]"></span>
      </span>
      <span>
        Support Promise: We reply within{" "}
        <strong className="font-semibold text-[var(--color-ink)]">24 hours</strong>
      </span>
    </div>
  );
}
