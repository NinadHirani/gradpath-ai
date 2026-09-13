import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import LocationMap from "@/app/components/LocationMap";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import SiteFooter from "@/app/components/SiteFooter";
import ContactInquiryForm from "./ContactInquiryForm";
import { Mail, Clock, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the GradPath AI team for student support, syllabus requests, PYQ datasets, or technical assistance.",
};

export default function ContactPage() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-grid w-full">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />

        <header className="page-hero-header">
          <h1 className="page-hero-title">
            Contact Academic Support
          </h1>
          <p className="page-hero-subtitle">
            Have questions about syllabus indexing, past paper coverage, or need technical help with your study plan? Reach our desk directly.
          </p>
          <div className="pt-4 flex justify-center">
            <ResponseTimePromise />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8 items-start">
          {/* Left: Contact Form (7 cols) */}
          <div className="lg:col-span-7">
            <ContactInquiryForm />
          </div>

          {/* Right: Direct Details & Campus Location (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="standard-card space-y-5">
              <h2 className="font-sans text-xl font-bold text-[var(--color-ink)] tracking-tight border-b border-[var(--color-hairline)] pb-3">
                Direct Channels
              </h2>

              <div className="space-y-4 text-xs sm:text-sm text-[var(--color-body)]">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-0.5">
                    <Mail size={14} />
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--color-ink)] block text-[11px] uppercase tracking-wider">
                      Student Support Desk
                    </span>
                    <a
                      href="mailto:support@gradpath.ai"
                      className="text-[var(--color-primary)] font-medium hover:underline text-xs sm:text-sm"
                    >
                      support@gradpath.ai
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-0.5">
                    <Clock size={14} />
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--color-ink)] block text-[11px] uppercase tracking-wider">
                      Support Desk Hours
                    </span>
                    <span className="leading-relaxed text-xs sm:text-sm">
                      Monday to Saturday: 9:00 AM to 7:00 PM IST
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen size={14} />
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--color-ink)] block text-[11px] uppercase tracking-wider">
                      Curriculum Submissions
                    </span>
                    <span className="leading-relaxed text-xs">
                      Submit university syllabi, Winter/Summer question paper PDFs, or suggested active recall flashcards.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <LocationMap />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
