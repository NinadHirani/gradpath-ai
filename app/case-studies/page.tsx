import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Student Case Studies",
  description: "Explore student outcome stories and see how university engineering students use GradPath AI to improve grades, save study time, and master syllabi.",
};

const CASE_STUDIES = [
  {
    name: "R. Patel",
    branch: "Computer Engineering",
    year: "3rd Year",
    problem: "Struggled to identify high-weightage topics in Data Structures before semester finals.",
    solution: "Analyzed 5 years of university PYQs with GradPath AI's exam intelligence engine.",
    result: "Boosted score from 6.2 SPI to 8.4 SPI by focusing revision time on top 20% high-yield syllabus concepts.",
  },
  {
    name: "M. Shah",
    branch: "Mechanical Engineering",
    year: "4th Year",
    problem: "Forgot complex Thermodynamics formulas and derivations within days of reading.",
    solution: "Used GradPath AI's automated Spaced Repetition System (SRS) for daily 10-minute active recall drills.",
    result: "Achieved a 95% retention rate on key formulas through exam week with zero last-minute cramming.",
  },
  {
    name: "K. Mehta",
    branch: "Electrical Engineering",
    year: "2nd Year",
    problem: "Felt overwhelmed organizing a week-by-week study roadmap across 6 dense engineering subjects.",
    solution: "Generated an Academic Copilot unit milestone roadmap mapped directly to exam dates.",
    result: "Saved 15+ hours of weekly study planning time while staying consistently 1 unit ahead of class lectures.",
  },
];

export default function CaseStudiesPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16 w-full">
        <Breadcrumbs items={[{ label: "Case Studies" }]} />

        <div className="text-center my-10 md:my-14 space-y-4">
          <h1 className="text-3xl md:text-5xl font-serif font-medium text-[var(--color-ink)] tracking-tight">
            Student Case Studies
          </h1>
          <p className="text-[var(--color-body)] max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
            Discover how students across technical universities leverage GradPath AI to master their curriculum and study with confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-10">
          {CASE_STUDIES.map((study, i) => (
            <div
              key={i}
              className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-6 md:p-7 shadow-sm flex flex-col justify-between space-y-5 hover:border-[var(--color-primary)]/40 transition-all"
            >
              <div>
                <div className="border-b border-[var(--color-hairline)] pb-4 mb-4">
                  <h2 className="font-serif font-semibold text-lg text-[var(--color-ink)]">
                    {study.name}
                  </h2>
                  <p className="text-xs font-medium text-[var(--color-primary)] mt-0.5">
                    {study.branch} • {study.year}
                  </p>
                </div>

                <div className="space-y-4 text-xs leading-relaxed">
                  <div>
                    <span className="font-semibold text-[var(--color-ink)] uppercase tracking-wider block mb-1 text-[11px]">
                      Challenge:
                    </span>
                    <p className="text-[var(--color-body)]">{study.problem}</p>
                  </div>

                  <div>
                    <span className="font-semibold text-[var(--color-ink)] uppercase tracking-wider block mb-1 text-[11px]">
                      GradPath Strategy:
                    </span>
                    <p className="text-[var(--color-body)]">{study.solution}</p>
                  </div>

                  <div>
                    <span className="font-semibold text-[#10b981] uppercase tracking-wider block mb-1 text-[11px]">
                      Verified Outcome:
                    </span>
                    <div className="text-[var(--color-ink)] bg-[rgba(16,185,129,0.08)] p-3 rounded-xl border border-[rgba(16,185,129,0.2)]">
                      {study.result}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--color-hairline)]">
                <Link
                  href="/"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline inline-flex items-center gap-1"
                >
                  Start your learning path <span>→</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
