import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Student Case Studies",
  description: "Explore real student outcome stories and see how GTU engineering students use GradPath AI to improve grades, save study time, and pass exams.",
};

const CASE_STUDIES = [
  {
    name: "R. Patel",
    branch: "Computer Engineering, GTU",
    year: "3rd Year",
    problem: "Struggled to identify high-weightage topics in Data Structures before GTU end-sem exams.",
    solution: "Uploaded 5 years of GTU PYQs to GradPath AI's pattern analysis engine.",
    result: "TODO(gradpath): replace with verified student outcome. Boosted score from 6.2 SPI to 8.4 SPI by focusing on top 20% syllabus topics.",
  },
  {
    name: "M. Shah",
    branch: "Mechanical Engineering, GTU",
    year: "4th Year",
    problem: "Forgot complex Thermodynamics formulas within days of revising.",
    solution: "Used GradPath AI's Spaced Repetition System (SRS) for daily 10-minute automated review sessions.",
    result: "TODO(gradpath): replace with verified student outcome. Achieved 95% retention rate on key formulas through exam week.",
  },
  {
    name: "K. Mehta",
    branch: "Electrical Engineering, GTU",
    year: "2nd Year",
    problem: "Felt overwhelmed trying to build a week-by-week study roadmap for 6 heavy subjects.",
    solution: "Generated an Academic Copilot roadmap aligned with GTU syllabus dates.",
    result: "TODO(gradpath): replace with verified student outcome. Saved 15+ hours of weekly study planning time.",
  },
];

export default function CaseStudiesPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="max-w-5xl mx-auto px-4 py-8 w-full">
        <Breadcrumbs items={[{ label: "Case Studies" }]} />

        <div className="text-center my-8 space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-slate-100">
            Student Case Studies
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-sm md:text-base">
            Discover how engineering students across Gujarat Technological University leverage AI to transform their study habits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-10">
          {CASE_STUDIES.map((study, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                      {study.name}
                    </h2>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      {study.branch} • {study.year}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs leading-relaxed">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-200 block mb-0.5">
                      Challenge:
                    </span>
                    <p className="text-slate-600 dark:text-slate-400">{study.problem}</p>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-200 block mb-0.5">
                      GradPath AI Strategy:
                    </span>
                    <p className="text-slate-600 dark:text-slate-400">{study.solution}</p>
                  </div>

                  <div>
                    <span className="font-semibold text-green-600 dark:text-green-400 block mb-0.5">
                      Outcome:
                    </span>
                    <p className="text-slate-700 dark:text-slate-300 bg-green-50 dark:bg-green-950/40 p-2.5 rounded-lg border border-green-200/50 dark:border-green-900/50">
                      {study.result}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline block text-center"
                >
                  Start your success story →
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
