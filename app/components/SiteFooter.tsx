import React from "react";
import Link from "next/link";
import Image from "next/image";

export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-surface-card)] py-12 md:py-16 text-[var(--color-body)] text-xs mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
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
          <span className="text-[var(--color-muted)] text-xs">
            © {new Date().getFullYear()} GradPath. All rights reserved.
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 font-medium">
          <Link href="/" className="hover:text-[var(--color-primary)] transition-colors">
            Home
          </Link>
          <Link href="/about" className="hover:text-[var(--color-primary)] transition-colors">
            About
          </Link>
          <Link href="/pricing" className="hover:text-[var(--color-primary)] transition-colors">
            Pricing
          </Link>
          <Link href="/case-studies" className="hover:text-[var(--color-primary)] transition-colors">
            Case Studies
          </Link>
          <Link href="/faq" className="hover:text-[var(--color-primary)] transition-colors">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-[var(--color-primary)] transition-colors">
            Contact
          </Link>
          <Link href="/privacy-policy" className="hover:text-[var(--color-primary)] transition-colors">
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
