"use client";

import React from "react";
import Link from "next/link";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import SiteFooter from "@/app/components/SiteFooter";
import {
  BookOpen,
  Repeat,
  Target,
  BrainCircuit,
  FileCode,
  Briefcase,
  Check,
  X,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Sparkles,
  Award
} from "lucide-react";

const CAPABILITIES = [
  {
    title: "5-Year PYQ Archive",
    description: "Curated paper clustering across Winter and Summer university examination cycles.",
    icon: BookOpen,
  },
  {
    title: "Formula & Math OCR",
    description: "High-precision character recognition for technical derivations and equations.",
    icon: FileCode,
  },
  {
    title: "Leitner Recall Intervals",
    description: "Automated active recall reviews at 1-day, 3-day, and 7-day checkpoints.",
    icon: Repeat,
  },
  {
    title: "Curriculum Alignment",
    description: "Branch-specific syllabus mapping across Computer, IT, Mechanical, and Electrical.",
    icon: Target,
  },
];

const PLATFORM_PILLARS = [
  {
    icon: BrainCircuit,
    title: "Persistent Academic Context",
    desc: "Maintains a structured profile of your current semester, enrolled subjects, and revision confidence across study sessions.",
  },
  {
    icon: BookOpen,
    title: "Past Paper Question Intelligence",
    desc: "Analyzes recurring examination patterns to identify high-weightage topics so you prioritize where marks are concentrated.",
  },
  {
    icon: Repeat,
    title: "Spaced Repetition Review Engine",
    desc: "Surfaces challenging definitions and derivations right before retention degrades, replacing stressful all-night cramming.",
  },
  {
    icon: FileCode,
    title: "Mathematical & Diagrammatic OCR",
    desc: "Upload handwritten lecture notes or past papers to extract clean formula prompts and problem sets directly into your queue.",
  },
  {
    icon: Target,
    title: "Milestone-Driven Roadmaps",
    desc: "Transforms dense 5-unit subject syllabi into week-by-week study milestones aligned directly with your university exam dates.",
  },
  {
    icon: Briefcase,
    title: "Industry Skill Mapping",
    desc: "Connects core coursework theory to practical engineering tooling and industry requirements for placement preparation.",
  },
];

const COMPARISON = [
  {
    feature: "Persistent Learning Velocity",
    generic: "Session resets on close; no memory of weak areas",
    gradpath: "Continuous profile tracking your confidence by syllabus unit",
  },
  {
    feature: "Exam Paper Intelligence",
    generic: "Generic answers with no knowledge of university question formats",
    gradpath: "Trained on 5-year archives of past university examination trends",
  },
  {
    feature: "Formula & Derivation Review",
    generic: "Static text explanations with no scheduled re-testing",
    gradpath: "Integrated Leitner active recall drills for equations and proofs",
  },
  {
    feature: "Curriculum Structure",
    generic: "Unstructured answers with no concept of semester timelines",
    gradpath: "Mapped directly to official university engineering syllabi",
  },
  {
    feature: "Data Privacy & Study Assets",
    generic: "Inputs often pooled into public foundational models",
    gradpath: "Secure, private storage with full student ownership of notes",
  },
];

export default function AboutPageClient() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-grid w-full">
        <Breadcrumbs items={[{ label: "About Us" }]} />

        {/* Hero Section */}
        <header className="page-hero-header">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] border border-[rgba(130,81,238,0.2)] mb-4">
            <Cpu size={13} />
            <span>Curriculum Intelligence Platform</span>
          </div>
          <h1 className="page-hero-title">
            Engineering Academic Intelligence
          </h1>
          <p className="page-hero-subtitle">
            GradPath AI replaces unstructured chatbots with a curriculum-aware study companion designed specifically for technical university students.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <Link
              href="/copilot"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--color-primary)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-primary-active)] transition-colors shadow-none"
            >
              <Sparkles size={14} />
              <span>Launch Copilot</span>
            </Link>
            <Link
              href="/case-studies"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs sm:text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-primary)] transition-colors"
            >
              <span>Explore Study Blueprints</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </header>

        {/* Real Platform Capabilities Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-8">
          {CAPABILITIES.map((cap, i) => {
            const Icon = cap.icon;
            return (
              <div key={i} className="standard-card flex flex-col space-y-2 p-5">
                <div className="w-8 h-8 rounded-lg bg-[rgba(130,81,238,0.08)] text-[var(--color-primary)] flex items-center justify-center mb-1">
                  <Icon size={16} />
                </div>
                <h2 className="font-sans tracking-tight font-semibold text-sm sm:text-base text-[var(--color-ink)]">
                  {cap.title}
                </h2>
                <p className="text-xs text-[var(--color-body)] leading-relaxed">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Platform Architecture & Core Pillars */}
        <section className="my-12 sm:my-16 space-y-8">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="font-sans tracking-tight font-medium text-2xl sm:text-3xl text-[var(--color-ink)]">
              Engineered for Technical Rigor
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-body)]">
              Technical subjects require structured reasoning, formula retention, and syllabus prioritization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLATFORM_PILLARS.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <div key={i} className="standard-card flex flex-col space-y-3">
                  <div className="w-8 h-8 rounded-lg bg-[rgba(130,81,238,0.1)] text-[var(--color-primary)] flex items-center justify-center">
                    <Icon size={16} />
                  </div>
                  <h3 className="font-sans tracking-tight font-semibold text-base text-[var(--color-ink)]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-[var(--color-body)] leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Comparison: GradPath AI vs Generic AI */}
        <section className="my-12 sm:my-16 space-y-6">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="font-sans tracking-tight font-medium text-2xl sm:text-3xl text-[var(--color-ink)]">
              Why Generic Chatbots Fall Short for Engineering
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-body)]">
              General-purpose AI tools lack curriculum awareness, examination paper context, and scheduled memory retention.
            </p>
          </div>

          <div className="standard-card overflow-x-auto p-0">
            <table className="w-full min-w-[540px] text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--color-hairline)] bg-[var(--color-surface-strong)]">
                  <th className="p-4 font-semibold text-[var(--color-ink)] w-1/3">Capability</th>
                  <th className="p-4 font-semibold text-[var(--color-muted)] w-1/3">Standard Chatbots</th>
                  <th className="p-4 font-semibold text-[var(--color-primary)] w-1/3">GradPath AI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-hairline)]">
                {COMPARISON.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[rgba(130,81,238,0.02)] transition-colors">
                    <td className="p-4 font-medium text-[var(--color-ink)] align-top">
                      {row.feature}
                    </td>
                    <td className="p-4 text-[var(--color-muted)] align-top">
                      <div className="flex items-start gap-2">
                        <X size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                        <span>{row.generic}</span>
                      </div>
                    </td>
                    <td className="p-4 text-[var(--color-ink)] align-top">
                      <div className="flex items-start gap-2">
                        <Check size={14} className="text-[var(--color-primary)] mt-0.5 flex-shrink-0" />
                        <span className="font-medium">{row.gradpath}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Engineering Philosophy & Data Standards */}
        <section className="standard-card my-8 border border-[var(--color-hairline)] space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[var(--color-primary)] font-semibold text-xs uppercase tracking-wider">
              <ShieldCheck size={15} />
              <span>Academic Integrity & Security</span>
            </div>
            <h3 className="font-sans tracking-tight font-medium text-xl sm:text-2xl text-[var(--color-ink)]">
              Our Academic Philosophy
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[var(--color-body)] leading-relaxed">
            <div className="space-y-2">
              <strong className="block text-sm font-sans tracking-tight font-semibold text-[var(--color-ink)]">
                Active Learning Over Passive Answers
              </strong>
              <p>
                We design AI interactions to build concept mastery through Socratic hints, derivation checkpoints, and recall prompts, rather than spoon-feeding unearned answers.
              </p>
            </div>
            <div className="space-y-2">
              <strong className="block text-sm font-sans tracking-tight font-semibold text-[var(--color-ink)]">
                Strict Syllabus Grounding
              </strong>
              <p>
                Explanations are calibrated against accredited university syllabi to avoid extraneous topics that waste study time before semester evaluations.
              </p>
            </div>
            <div className="space-y-2">
              <strong className="block text-sm font-sans tracking-tight font-semibold text-[var(--color-ink)]">
                Student Data Sovereignty
              </strong>
              <p>
                Your uploaded notes, flashcard scores, and learning velocity data remain strictly private to your account and are never used to train public models.
              </p>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <div className="standard-card my-12 text-center py-10 space-y-4 bg-gradient-to-b from-[rgba(130,81,238,0.05)] to-transparent border border-[rgba(130,81,238,0.2)]">
          <h2 className="font-sans tracking-tight font-medium text-2xl sm:text-3xl text-[var(--color-ink)]">
            Begin Your Structured Study Strategy
          </h2>
          <p className="text-xs sm:text-sm text-[var(--color-body)] max-w-lg mx-auto leading-relaxed">
            Access past paper analytics, curriculum breakdown roadmaps, and automated spaced repetition reviews.
          </p>
          <div className="pt-2 flex justify-center">
            <Link
              href="/copilot"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[var(--color-primary)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-primary-active)] transition-colors shadow-none"
            >
              <span>Get Started with Academic Copilot</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
