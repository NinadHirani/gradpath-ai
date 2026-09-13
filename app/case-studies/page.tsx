import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";
import { BookOpen, Target, BrainCircuit, ArrowRight, Share2, Sparkles, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Study Methodologies & Curriculum Guides",
  description: "Evidence-based engineering study workflows, syllabus prioritization frameworks, and past paper analytics designed for university exam excellence.",
};

const METHODOLOGIES = [
  {
    title: "The 14-Day GTU Exam Blueprint",
    subtitle: "Systematic Syllabus Coverage",
    badge: "Exam Sprint",
    overview: "A phased curriculum schedule that groups syllabus units into high-frequency modules and secondary theory, preventing last-minute cramming.",
    steps: [
      "Days 1 to 4: Map previous 5-year question clusters and mark distributions across Units 1 to 3.",
      "Days 5 to 9: Complete active derivations and core numerical sets using flashcard prompts.",
      "Days 10 to 12: Timed 70-mark mock paper runs under strict university examination constraints.",
      "Days 13 to 14: Rapid formula sheet review and selective revision of low-confidence question tags."
    ],
    outcome: "Eliminates panic study cycles by isolating the 30% of syllabus content that drives over 70% of exam weightage.",
    icon: Target,
  },
  {
    title: "The PYQ 80/20 Analysis Protocol",
    subtitle: "High-Yield Question Clustering",
    badge: "Past Papers",
    overview: "Instead of revising 500 textbook pages sequentially, this protocol cross-references 10 past exam sessions to isolate recurring core questions.",
    steps: [
      "Aggregate and cluster questions from Winter and Summer university examination cycles.",
      "Categorize questions into recurring concepts, variations, and isolated one-off theory topics.",
      "Draft modular answer blueprints meeting university evaluation rubric standards (diagrams, steps, key assumptions).",
      "Test recall against variations of the same underlying engineering derivation."
    ],
    outcome: "Reduces redundant reading hours by focusing analytical energy where evaluation marks are concentrated.",
    icon: BookOpen,
  },
  {
    title: "Derivation & Formula Retention System",
    subtitle: "Leitner Active Recall Framework",
    badge: "Retention",
    overview: "Overcoming the forgetting curve in mathematically dense subjects like Thermodynamics, Control Systems, and Electromagnetic Theory.",
    steps: [
      "Deconstruct complex multi-step derivations into 3 to 4 sequential reasoning checkpoints.",
      "Schedule active recall sessions at intervals of 1 day, 3 days, and 7 days post-lecture.",
      "Re-derive formulas on blank sheets without looking at reference notes or solution manuals.",
      "Log errors directly into the review queue for automated re-testing before finals."
    ],
    outcome: "Secures long-term recall of equations and theoretical proofs under high-stress exam conditions.",
    icon: BrainCircuit,
  },
];

export default function CaseStudiesPage() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-grid w-full">
        <Breadcrumbs items={[{ label: "Case Studies & Methodologies" }]} />

        <header className="page-hero-header">
          <h1 className="page-hero-title">
            Study Methodologies & Blueprints
          </h1>
          <p className="page-hero-subtitle">
            Systematic study frameworks and past-paper analytical strategies used by technical university students to master demanding engineering curricula.
          </p>
        </header>

        {/* Methodology Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 my-8">
          {METHODOLOGIES.map((method, idx) => {
            const IconComponent = method.icon;
            return (
              <div
                key={idx}
                className="standard-card flex flex-col justify-between space-y-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--color-hairline)] pb-4 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[rgba(130,81,238,0.1)] text-[var(--color-primary)] flex items-center justify-center flex-shrink-0">
                        <IconComponent size={16} />
                      </div>
                      <div>
                        <h2 className="font-sans tracking-tight font-semibold text-base sm:text-lg text-[var(--color-ink)] leading-snug">
                          {method.title}
                        </h2>
                        <p className="text-[11px] text-[var(--color-muted)] font-medium">
                          {method.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--color-surface-strong)] text-[var(--color-body)] border border-[var(--color-hairline)]">
                      {method.badge}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--color-body)] leading-relaxed mb-4">
                    {method.overview}
                  </p>

                  <div className="space-y-3">
                    <span className="font-semibold text-[var(--color-ink)] uppercase tracking-wider block text-[11px]">
                      Execution Framework:
                    </span>
                    <ol className="space-y-2">
                      {method.steps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2 text-xs text-[var(--color-body)] leading-relaxed">
                          <CheckCircle2 size={13} className="text-[var(--color-primary)] mt-0.5 flex-shrink-0" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
                  <div className="text-xs text-[var(--color-ink)] bg-[rgba(130,81,238,0.06)] p-3 rounded-lg border border-[rgba(130,81,238,0.15)] leading-relaxed">
                    <strong className="block text-[11px] uppercase tracking-wide text-[var(--color-primary)] mb-0.5">Key Impact:</strong>
                    {method.outcome}
                  </div>
                  <Link
                    href="/copilot"
                    className="text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-active)] inline-flex items-center gap-1 transition-colors"
                  >
                    Apply blueprint in Copilot <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Authentic Student Submission Callout */}
        <div className="standard-card mt-12 mb-8 bg-gradient-to-r from-[rgba(130,81,238,0.04)] to-transparent border border-[rgba(130,81,238,0.2)]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-[var(--color-primary)] font-semibold text-xs uppercase tracking-wider">
                <Share2 size={14} />
                <span>Peer Knowledge Contribution</span>
              </div>
              <h3 className="font-sans tracking-tight font-medium text-xl text-[var(--color-ink)]">
                Have an effective study blueprint or syllabus breakdown?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-body)] leading-relaxed">
                We document authentic, field-tested study methodologies and university past paper workflows created by engineering students. Share your framework with the academic community.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--color-primary)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-primary-active)] transition-colors whitespace-nowrap flex-shrink-0"
            >
              <Sparkles size={14} />
              <span>Submit Your Study Guide</span>
            </Link>
          </div>
        </div>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
