import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 - Page Not Found",
  description: "The page you are looking for does not exist or has been moved.",
};

export default function NotFound() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col items-center justify-center bg-[var(--color-canvas)] px-4 text-center py-12">
      <div className="max-w-md w-full bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-8 sm:p-10 shadow-xl space-y-6">
        <div className="flex justify-center">
          <Image
            src="/logo-purple.png"
            alt="GradPath AI logo"
            width={64}
            height={64}
            className="rounded-xl shadow-sm"
          />
        </div>

        <div className="space-y-3">
          <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wider bg-[var(--accent-purple-dim)] text-[var(--color-primary)] border border-[rgba(130,81,238,0.2)]">
            404 Error
          </span>
          <h1 className="text-3xl font-sans font-bold text-[var(--color-ink)] tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm text-[var(--color-body)] leading-relaxed">
            Sorry, we couldn&apos;t find the page you were looking for. It might have been moved, renamed, or deleted.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 bg-[#8251ee] hover:bg-[#7342df] text-white font-medium rounded-lg text-sm transition-all shadow-sm active:scale-[0.99]"
          >
            Back to Home
          </Link>
          <Link
            href="/pricing"
            className="w-full sm:w-auto px-5 py-2.5 border border-[var(--color-hairline)] bg-[var(--color-surface-strong)] hover:bg-[var(--color-hairline-soft)] text-[var(--color-ink)] font-medium rounded-lg text-sm transition-all"
          >
            View Pricing
          </Link>
          <Link
            href="/about"
            className="w-full sm:w-auto px-5 py-2.5 border border-[var(--color-hairline)] bg-[var(--color-surface-strong)] hover:bg-[var(--color-hairline-soft)] text-[var(--color-ink)] font-medium rounded-lg text-sm transition-all"
          >
            About Us
          </Link>
        </div>
      </div>
    </div>
  );
}
