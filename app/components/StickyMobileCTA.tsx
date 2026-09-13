"use client";

import React from "react";
import Link from "next/link";

export default function StickyMobileCTA() {
  return (
    <div className="fixed bottom-0 left-0 right-0 pt-3.5 px-4 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] bg-[var(--color-surface-card)]/95 backdrop-blur-md border-t border-[var(--color-hairline)] z-50 md:hidden flex items-center justify-between gap-3 shadow-lg">
      <div className="text-xs sm:text-sm text-[var(--color-ink)] font-medium truncate">
        Accelerate your GTU prep today
      </div>
      <Link
        href="/"
        className="min-h-[44px] px-4 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-active)] text-white text-xs sm:text-sm font-medium rounded-lg transition-all shadow-md whitespace-nowrap active:scale-[0.98] flex items-center justify-center shrink-0"
      >
        Start Free →
      </Link>
    </div>
  );
}
