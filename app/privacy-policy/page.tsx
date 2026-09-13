import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read the Privacy Policy for GradPath AI to understand how we collect, use, protect, and handle your student data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-content w-full">
        <Breadcrumbs items={[{ label: "Privacy Policy" }]} />

        <div className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-8 md:p-12 shadow-sm my-8 space-y-8 text-[var(--color-body)] text-xs sm:text-sm leading-relaxed">
          <div className="border-b border-[var(--color-hairline)] pb-6">
            <h1 className="text-3xl md:text-4xl font-sans font-bold text-[var(--color-ink)] tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xs text-[var(--color-muted)] mt-2">
              Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} • GradPath AI Trust & Safety
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              1. Information We Collect
            </h2>
            <p>
              GradPath AI collects academic and account information strictly to deliver personalized study tools and memory features. This includes:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong>Account Data:</strong> Name, email address, and authentication identity via Supabase Auth.</li>
              <li><strong>Academic Data:</strong> Course syllabi, semester details, study roadmaps, flashcard performance, and uploaded study materials.</li>
              <li><strong>Usage & Performance Data:</strong> Anonymous telemetry and aggregated pageviews to improve responsiveness.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              2. How We Use Information
            </h2>
            <p>
              We use your data exclusively to generate structured study roadmaps, calibrate spaced repetition review intervals, extract high-yield past paper topics, and personalize AI explanations to your learning velocity.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              3. Third-Party Service Providers
            </h2>
            <p>
              We partner only with enterprise-grade infrastructure providers necessary to maintain the application:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong>Supabase:</strong> Secure encrypted database storage and authentication.</li>
              <li><strong>Razorpay:</strong> Secure payment gateway compliance for subscription plans.</li>
              <li><strong>Sentry:</strong> Real-time application reliability and error monitoring.</li>
              <li><strong>Groq & LLM APIs:</strong> High-speed inference for roadmap synthesis and concept breakdowns.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              4. Data Retention & Your Rights
            </h2>
            <p>
              You maintain ownership of your study materials and roadmaps. You can export or delete your learning history and account anytime by contacting us at{" "}
              <a href="mailto:support@gradpath.ai" className="text-[var(--color-primary)] font-medium hover:underline">
                support@gradpath.ai
              </a>.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-[var(--color-hairline)]">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              5. Contact Us
            </h2>
            <p>
              If you have any questions regarding our data practices or privacy protections, reach out to our privacy desk at{" "}
              <a href="mailto:support@gradpath.ai" className="text-[var(--color-primary)] font-medium hover:underline">
                support@gradpath.ai
              </a>.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
