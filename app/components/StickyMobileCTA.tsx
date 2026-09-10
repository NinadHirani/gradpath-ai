"use client";

import React from "react";
import Link from "next/link";

export default function StickyMobileCTA() {
  return (
    <div className="fixed bottom-0 left-0 right-0 p-3.5 bg-[var(--color-surface-card)]/95 backdrop-blur-md border-t border-[var(--color-hairline)] z-50 md:hidden flex items-center justify-between gap-3 shadow-lg">
      <div className="text-xs text-[var(--color-ink)] font-medium">
        Accelerate your GTU prep today
      </div>
      <Link
        href="/"
        className="px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-active)] text-white text-xs font-medium rounded-xl transition-all shadow-md whitespace-nowrap active:scale-[0.98]"
      >
        Start Free →
      </Link>
    </div>
  );
}
