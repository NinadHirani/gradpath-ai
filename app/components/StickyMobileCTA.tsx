"use client";

import React from "react";
import Link from "next/link";

export default function StickyMobileCTA() {
  return (
    <div className="fixed bottom-0 left-0 right-0 p-3 bg-white/95 dark:bg-slate-950/90 backdrop-blur border-t border-slate-200 dark:border-slate-800 z-50 md:hidden flex items-center justify-between gap-3 shadow-lg">
      <div className="text-xs text-slate-800 dark:text-slate-300 font-medium">
        Accelerate your GTU prep today
      </div>
      <Link
        href="/"
        className="px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-active)] text-white text-xs font-semibold rounded-lg transition-colors shadow-sm whitespace-nowrap"
      >
        Start Free →
      </Link>
    </div>
  );
}
