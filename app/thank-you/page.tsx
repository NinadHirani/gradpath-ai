import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Thank you for reaching out to GradPath AI. We have received your submission.",
};

export default function ThankYouPage() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-12 w-full flex-1 flex flex-col justify-center">
        <Breadcrumbs items={[{ label: "Thank You" }]} />

        <div className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-8 md:p-12 shadow-sm text-center my-8 space-y-6">
          <div className="w-16 h-16 bg-[var(--accent-purple-dim)] text-[var(--color-primary)] border border-[rgba(130,81,238,0.25)] rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold shadow-xs">
            ✓
          </div>

          <h1 className="text-3xl md:text-4xl font-sans font-bold text-[var(--color-ink)] tracking-tight">
            Submission Confirmed
          </h1>

          <p className="text-[var(--color-body)] max-w-lg mx-auto text-sm md:text-base leading-relaxed">
            We have received your message. A member of the GradPath academic team will review your inquiry shortly.
          </p>

          <div className="bg-[var(--color-surface-strong)] rounded-xl p-6 text-left max-w-md mx-auto space-y-3 border border-[var(--color-hairline)]">
            <h2 className="font-sans font-semibold text-[var(--color-ink)] text-sm">
              What happens next?
            </h2>
            <ul className="text-xs text-[var(--color-body)] space-y-2 list-disc list-inside leading-relaxed">
              <li>Our team reviews your curriculum or account inquiry.</li>
              <li>You will receive an email response with direct solutions.</li>
              <li>You can continue generating study roadmaps and revising topics immediately.</li>
            </ul>
          </div>

          <div className="pt-2">
            <ResponseTimePromise />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
            <Link
              href="/"
              className="px-6 py-3 bg-[#8251ee] hover:bg-[#7342df] text-white font-medium rounded-lg text-sm transition-all shadow-sm active:scale-[0.99]"
            >
              Back to Study Hub →
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 border border-[var(--color-hairline)] bg-[var(--color-surface-strong)] hover:bg-[var(--color-hairline-soft)] text-[var(--color-ink)] font-medium rounded-lg text-sm transition-all"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
