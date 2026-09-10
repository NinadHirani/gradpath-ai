import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import LocationMap from "@/app/components/LocationMap";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the GradPath AI team for student support, feedback, partnership opportunities, or office visits.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-16 w-full">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />

        <div className="text-center my-10 md:my-14 space-y-4">
          <h1 className="text-3xl md:text-5xl font-serif font-medium text-[var(--color-ink)] tracking-tight">
            Contact Us
          </h1>
          <p className="text-[var(--color-body)] max-w-lg mx-auto text-sm md:text-base leading-relaxed">
            Have questions, feedback, or need help with your study plan? Reach out to the GradPath team.
          </p>
          <div className="pt-2">
            <ResponseTimePromise />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 my-10 items-start">
          <div className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
            <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)] tracking-tight">
              Get in Touch
            </h2>

            <div className="space-y-5 text-xs sm:text-sm text-[var(--color-body)]">
              <div>
                <span className="font-semibold text-[var(--color-ink)] block mb-1 text-xs uppercase tracking-wider">
                  Support Email:
                </span>
                <a
                  href="mailto:support@gradpath.ai"
                  className="text-[var(--color-primary)] font-medium hover:underline text-sm"
                >
                  support@gradpath.ai
                </a>
              </div>

              <div>
                <span className="font-semibold text-[var(--color-ink)] block mb-1 text-xs uppercase tracking-wider">
                  Student Support Hours:
                </span>
                <span className="leading-relaxed">Monday – Saturday, 9:00 AM – 7:00 PM IST</span>
              </div>

              <div>
                <span className="font-semibold text-[var(--color-ink)] block mb-1 text-xs uppercase tracking-wider">
                  Academic Inquiries:
                </span>
                <span className="leading-relaxed">Syllabus submissions, PYQ datasets, and university partnerships.</span>
              </div>
            </div>
          </div>

          <LocationMap />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
