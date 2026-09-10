import React from "react";
import Link from "next/link";
import Image from "next/image";

export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-10 text-slate-600 dark:text-slate-400 text-sm mt-auto">
      <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <Image
            src="/logo-icon-purple.png"
            alt="GradPath AI logo"
            width={28}
            height={28}
            className="rounded"
          />
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            GradPath AI
          </span>
          <span className="text-xs text-slate-500">
            © {new Date().getFullYear()} All rights reserved.
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-6 font-medium">
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Home
          </Link>
          <Link href="/about" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            About
          </Link>
          <Link href="/pricing" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Pricing
          </Link>
          <Link href="/case-studies" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Case Studies
          </Link>
          <Link href="/faq" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Contact
          </Link>
          <Link href="/privacy-policy" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
