import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read the Privacy Policy for GradPath AI to understand how we collect, use, protect, and handle your data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="max-w-4xl mx-auto px-4 py-8 w-full">
        <Breadcrumbs items={[{ label: "Privacy Policy" }]} />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-10 shadow-sm my-8 space-y-8 text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 mt-2">
              Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} • TODO(gradpath): legal review required
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              1. Information We Collect
            </h2>
            <p>
              GradPath AI collects information to provide better services to students. This includes:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li><strong>Account Data:</strong> Name, email address, and authentication credentials via Supabase Auth.</li>
              <li><strong>Academic Data:</strong> GTU branch, semester, study roadmaps, flashcard performance, and uploaded study materials.</li>
              <li><strong>Usage & Analytics Data:</strong> Pageviews and user interactions tracked via Google Analytics (GA4).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              2. How We Use Information
            </h2>
            <p>
              We use collected information to personalize your learning experience, power the AI study assistant, generate GTU PYQ insights, process payments, and improve platform performance.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              3. Third-Party Service Providers
            </h2>
            <p>
              We share data with trusted third-party providers solely to operate our service:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li><strong>Supabase:</strong> Database and authentication hosting.</li>
              <li><strong>Razorpay:</strong> Secure payment processing for subscription plans.</li>
              <li><strong>Sentry:</strong> Real-time application error monitoring and debugging.</li>
              <li><strong>Groq & LLM APIs:</strong> AI model inference for chat, flashcards, and roadmap generation.</li>
              <li><strong>Google Analytics (GA4):</strong> Aggregated site usage measurement.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              4. Cookies and Tracking
            </h2>
            <p>
              GradPath AI uses session cookies for authentication, user preferences, and Google Analytics. You can adjust your browser settings to refuse cookies, though some features may become unavailable.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              5. Your Rights & Data Deletion
            </h2>
            <p>
              You have the right to access, export, or request the deletion of your personal data at any time. Contact us at support@gradpath.ai to initiate a data deletion request.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              6. Contact Us
            </h2>
            <p>
              If you have any questions about this Privacy Policy, please email us at{" "}
              <a href="mailto:support@gradpath.ai" className="text-blue-600 dark:text-blue-400 underline">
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
