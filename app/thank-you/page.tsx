import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Thank you for reaching out to GradPath AI. We have received your submission.",
};

export default function ThankYouPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="max-w-4xl mx-auto px-4 py-8 w-full">
        <Breadcrumbs items={[{ label: "Thank You" }]} />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 md:p-12 shadow-sm text-center my-8 space-y-6">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">
            ✓
          </div>

          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            Thank You!
          </h1>

          <p className="text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            Your submission has been received successfully. We appreciate your interest in GradPath AI.
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 text-left max-w-md mx-auto space-y-3 border border-slate-200 dark:border-slate-800">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
              What happens next?
            </h2>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-disc list-inside">
              <li>Our team will review your inquiry details.</li>
              <li>You will receive an email response with next steps.</li>
              <li>You can start using GradPath AI features immediately.</li>
            </ul>
          </div>

          <div className="pt-2">
            <ResponseTimePromise />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg text-sm transition-colors shadow-sm"
            >
              Start Studying Now →
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium rounded-lg text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
