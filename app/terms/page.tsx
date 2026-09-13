import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Read the Terms and Conditions for GradPath AI to understand service usage, academic integrity, intellectual property, and billing policies.",
};

export default function TermsPage() {
  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-content w-full">
        <Breadcrumbs items={[{ label: "Terms and Conditions" }]} />

        <div className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-8 md:p-12 shadow-sm my-6 space-y-8 text-[var(--color-body)] text-xs sm:text-sm leading-relaxed">
          <div className="border-b border-[var(--color-hairline)] pb-6">
            <h1 className="text-3xl md:text-4xl font-sans font-bold text-[var(--color-ink)] tracking-tight">
              Terms and Conditions
            </h1>
            <p className="text-xs text-[var(--color-muted)] mt-2">
              Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} • GradPath AI Legal
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              1. Platform Overview and Academic Intent
            </h2>
            <p>
              GradPath AI operates as an engineering curriculum companion and study tool designed to assist university students in understanding syllabus topics, reviewing past paper question patterns, and practicing active recall. The platform does not guarantee specific exam outcomes, grades, or university rankings.
            </p>
            <p>
              Users agree to utilize GradPath AI strictly for personal educational study and exam preparation. Using the service for academic dishonesty, unauthorized live-exam assistance, or circumvention of institutional evaluation policies is strictly prohibited.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              2. User Accounts and Authentication
            </h2>
            <p>
              To access personalized features including saved roadmaps, past paper analyses, and flashcard queues, users register through authenticated credentials. You are responsible for safeguarding your login details and for all activity conducted through your account.
            </p>
            <p>
              GradPath AI reserves the right to suspend or terminate accounts that exhibit abnormal automated request spikes, credential sharing, or abusive access patterns that threaten infrastructure stability.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              3. Study Materials, OCR, and Document Processing
            </h2>
            <p>
              Students may upload study notes, past university question papers (PYQs), and syllabus PDFs to generate review questions and topic summaries. By submitting materials to the platform, you verify that you have the necessary legal right or fair-use educational privilege to do so.
            </p>
            <p>
              You retain all ownership rights over your uploaded personal materials. GradPath AI processes these documents through automated optical character recognition (OCR) and indexing pipelines solely to generate the requested analysis and flashcards for your account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              4. Subscription Plans and Billing
            </h2>
            <p>
              Certain advanced capabilities, including full 5-year PYQ frequency archives and unlimited copilot queries, are offered under paid subscription tiers. Billing is managed securely via compliant payment processors such as Razorpay.
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong>Billing Cycles:</strong> Subscriptions are billed on a recurring monthly or semester basis according to the selected plan at checkout.</li>
              <li><strong>Cancellations:</strong> You can cancel your subscription at any time via your account settings. Access to premium features continues until the conclusion of the current prepaid billing period.</li>
              <li><strong>Refunds:</strong> If you experience technical defects or service interruptions preventing access within the first 7 days of purchase, contact support@gradpath.ai for review.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              5. Intellectual Property
            </h2>
            <p>
              The platform interfaces, recommendation algorithms, user interfaces, branding, and proprietary software code are the intellectual property of GradPath AI. You may not copy, reverse-engineer, decompile, scrape, or redistribute any core platform assets without explicit written authorization.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              6. Limitation of Liability
            </h2>
            <p>
              GradPath AI is provided on an &quot;as-is&quot; and &quot;as-available&quot; basis. While we strive for absolute accuracy in OCR transcription, question classification, and syllabus mapping, university examination boards occasionally revise syllabi or grading schemes without notice. GradPath AI accepts no liability for syllabus discrepancies or university assessment results.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-[var(--color-hairline)]">
            <h2 className="text-xl font-sans font-semibold text-[var(--color-ink)] tracking-tight">
              7. Questions and Legal Inquiries
            </h2>
            <p>
              For any questions regarding these Terms and Conditions or institutional partnership inquiries, please contact our legal desk at{" "}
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
