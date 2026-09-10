"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import Testimonials from "@/app/components/Testimonials";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";

const FEATURES = [
  {
    icon: "🧠",
    title: "AI Memory System",
    desc: "Remembers your weak areas, study patterns, and progress across sessions. Every conversation makes it smarter about you.",
  },
  {
    icon: "📊",
    title: "Learning Analytics",
    desc: "Track retention scores, study velocity, and weakness heatmaps. Real data, not guesswork.",
  },
  {
    icon: "🔄",
    title: "Spaced Repetition",
    desc: "Built-in SRS engine surfaces topics right before you forget them. Scientifically proven to boost retention.",
  },
  {
    icon: "📋",
    title: "PYQ Pattern Analysis",
    desc: "Upload past exam papers and discover which topics appear in 80%+ of papers. Study smart, not hard.",
  },
  {
    icon: "🎓",
    title: "Academic Copilot",
    desc: "Generate structured study roadmaps for any syllabus. Break semesters into week-by-week plans.",
  },
  {
    icon: "💼",
    title: "Career Alignment",
    desc: "Align your coursework with industry skills. Know which subjects matter most for your dream role.",
  },
];

const STATS = [
  { value: "10K+", label: "Study Sessions" },
  { value: "50+", label: "Subjects Covered" },
  { value: "95%", label: "Retention Boost" },
  { value: "24/7", label: "Availability" },
];

const TEAM = [
  {
    name: "Founder & Lead Strategist",
    role: "Academic Product Lead",
    image: "/logo-icon-purple.png", // TODO(gradpath): add real team photo
    alt: "Founder & Lead Strategist at GradPath AI",
  },
  {
    name: "Engineering Lead",
    role: "AI & Systems Architecture",
    image: "/logo-icon-purple.png", // TODO(gradpath): add real team photo
    alt: "Engineering Lead at GradPath AI",
  },
  {
    name: "Student Success Lead",
    role: "Curriculum & PYQ Analysis",
    image: "/logo-icon-purple.png", // TODO(gradpath): add real team photo
    alt: "Student Success Lead at GradPath AI",
  },
];

function AnimatedCounter({ target, suffix = "" }: { target: string; suffix?: string }) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const num = parseInt(target.replace(/[^0-9]/g, ""));
    if (isNaN(num)) {
      setDisplay(target);
      return;
    }

    let current = 0;
    const step = Math.ceil(num / 40);
    const interval = setInterval(() => {
      current += step;
      if (current >= num) {
        current = num;
        clearInterval(interval);
      }
      const formatted = target.includes("K")
        ? `${Math.floor(current / 1000)}K+`
        : target.includes("%")
          ? `${current}%`
          : `${current}${suffix}`;
      setDisplay(formatted);
    }, 40);

    return () => clearInterval(interval);
  }, [target, suffix]);

  return <span>{display}</span>;
}

export default function AboutPageClient() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="about-page max-w-6xl mx-auto px-4 w-full">
        <Breadcrumbs items={[{ label: "About Us" }]} />

        {/* Hero Section (CTA above the fold) */}
        <section className="about-hero">
          <div className="about-hero-glow" />
          <div className="about-hero-content">
            <span className="about-badge">🚀 Built for GTU Students</span>
            <h1 className="about-title">
              Your AI Study Buddy That
              <span className="about-title-gradient"> Actually Remembers You</span>
            </h1>
            <p className="about-subtitle">
              Unlike generic AI chatbots, GradPath AI learns your strengths,
              tracks your weaknesses, and builds a personalized study strategy that
              evolves with every conversation.
            </p>
            <div className="about-hero-actions">
              <Link href="/" className="btn-premium about-cta-primary">
                Get Started Free →
              </Link>
              <Link href="/pricing" className="about-cta-secondary">
                View Pricing
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Bar */}
        <section className="about-stats">
          {STATS.map((stat, i) => (
            <div key={i} className="about-stat-item">
              <span className="about-stat-value">
                <AnimatedCounter target={stat.value} />
              </span>
              <span className="about-stat-label">{stat.label}</span>
            </div>
          ))}
        </section>

        {/* How It Works */}
        <section className="about-section">
          <h2 className="about-section-title">How It Works</h2>
          <p className="about-section-subtitle">Three steps to smarter studying</p>

          <div className="about-steps">
            <div className="about-step">
              <div className="about-step-number">1</div>
              <h3>Tell Us About You</h3>
              <p>Quick onboarding — your subjects, university, and exam dates. Takes 2 minutes.</p>
            </div>
            <div className="about-step-arrow">→</div>
            <div className="about-step">
              <div className="about-step-number">2</div>
              <h3>Chat & Learn</h3>
              <p>Study any topic. The AI adapts to your level, tracks weak areas, and remembers context.</p>
            </div>
            <div className="about-step-arrow">→</div>
            <div className="about-step">
              <div className="about-step-number">3</div>
              <h3>Get Smarter Daily</h3>
              <p>SRS reviews, PYQ insights, and personalized study plans — all automated.</p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="about-section">
          <h2 className="about-section-title">Core Features</h2>
          <p className="about-section-subtitle">Everything you need to ace your exams</p>

          <div className="about-features-grid">
            {FEATURES.map((feature, i) => (
              <div key={i} className="about-feature-card card-premium">
                <span className="about-feature-icon">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Differentiator */}
        <section className="about-section about-diff-section">
          <h2 className="about-section-title">Why Not Just Use ChatGPT?</h2>
          <div className="about-comparison">
            <div className="about-comp-col about-comp-generic">
              <h3>❌ Generic AI</h3>
              <ul>
                <li>Forgets everything each session</li>
                <li>No idea what you're weak at</li>
                <li>No exam paper analysis</li>
                <li>No spaced repetition</li>
                <li>Same response for everyone</li>
              </ul>
            </div>
            <div className="about-comp-col about-comp-ours">
              <h3>✅ GradPath AI</h3>
              <ul>
                <li>Remembers your entire learning history</li>
                <li>Tracks and targets weak areas</li>
                <li>Analyzes past exam patterns</li>
                <li>Built-in SRS with smart scheduling</li>
                <li>Responses tailored to your level</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <Testimonials />

        {/* Meet the Team Section (Item 20) */}
        <section className="about-section my-12">
          <h2 className="about-section-title">Meet the Team</h2>
          <p className="about-section-subtitle">
            Passionate educators and engineers dedicated to empowering engineering students.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {TEAM.map((member, i) => (
              <div key={i} className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-7 text-center shadow-sm hover:border-[var(--color-primary)]/40 transition-all">
                <div className="relative w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden border-2 border-[rgba(130,81,238,0.25)] bg-[var(--color-surface-strong)] flex items-center justify-center shadow-inner">
                  <Image
                    src={member.image}
                    alt={member.alt}
                    width={96}
                    height={96}
                    className="object-cover"
                  />
                </div>
                <h3 className="font-serif font-semibold text-[var(--color-ink)] text-lg">
                  {member.name}
                </h3>
                <p className="text-xs text-[var(--color-primary)] font-medium mt-1">
                  {member.role}
                </p>
                <p className="text-xs text-[var(--color-muted)] mt-2 italic">
                  Academic Innovation Team
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="about-section about-cta-section mb-12">
          <h2 className="about-cta-title">Ready to Start Studying Smarter?</h2>
          <p className="about-cta-desc">
            Join thousands of GTU engineering students who are studying more effectively.
          </p>
          <div className="about-hero-actions">
            <Link href="/" className="btn-premium about-cta-primary">
              Get Started Free →
            </Link>
          </div>
        </section>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
