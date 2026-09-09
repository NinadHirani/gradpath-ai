import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import LocationMap from "@/app/components/LocationMap";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import SiteFooter from "@/app/components/SiteFooter";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the GradPath AI team for student support, feedback, partnership opportunities, or office visits.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="max-w-4xl mx-auto px-4 py-8 w-full">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />

        <div className="text-center my-8 space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-slate-100">
            Contact Us
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-lg mx-auto text-sm md:text-base">
            Have a question, feedback, or need help with your account? Reach out to our team.
          </p>
          <div className="pt-1">
            <ResponseTimePromise />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 my-10">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Get in Touch
            </h2>

            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-200 block">
                  Support Email:
                </span>
                <a
                  href="mailto:support@gradpath.ai"
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  support@gradpath.ai
                </a>
              </div>

              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-200 block">
                  Student Support Hours:
                </span>
                <span>TODO(gradpath): confirm hours (e.g. Mon–Fri 9 AM – 6 PM IST)</span>
              </div>

              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-200 block">
                  Phone / WhatsApp:
                </span>
                <span>TODO(gradpath): confirm phone number</span>
              </div>
            </div>
          </div>

          <LocationMap />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
