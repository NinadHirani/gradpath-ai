import React from "react";
import Link from "next/link";
import Image from "next/image";

export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-surface-card)] py-12 md:py-16 text-[var(--color-body)] text-xs mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <Image
              src="/logo-icon-purple.png"
              alt="GradPath AI logo"
              width={28}
              height={28}
              className="rounded-md shadow-xs"
            />
            <span className="font-serif font-semibold text-sm text-[var(--color-ink)] tracking-tight">
              GradPath AI
            </span>
          </div>
          <span className="text-[var(--color-muted)] text-xs">
            © {new Date().getFullYear()} GradPath. All rights reserved.
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 sm:gap-x-7 font-medium">
          <Link href="/" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Home
          </Link>
          <Link href="/about" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            About
          </Link>
          <Link href="/pricing" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Pricing
          </Link>
          <Link href="/case-studies" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Case Studies
          </Link>
          <Link href="/faq" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            FAQ
          </Link>
          <Link href="/contact" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Contact
          </Link>
          <Link href="/privacy-policy" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="min-h-[44px] inline-flex items-center px-1.5 py-2 hover:text-[var(--color-primary)] transition-colors">
            Terms & Conditions
          </Link>
        </nav>
      </div>
    </footer>
  );
}
