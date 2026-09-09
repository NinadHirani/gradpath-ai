import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import FAQAccordion from "@/app/components/FAQAccordion";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";
import JsonLd from "@/app/components/JsonLd";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Find answers to common questions about GradPath AI features, pricing, GTU syllabus coverage, data safety, and student support.",
};

const FAQS = [
  {
    question: "Is GradPath AI free to use?",
    answer: "TODO(gradpath): confirm tier details. Yes! GradPath AI offers a generous Free tier that includes daily chat messages, document uploads, and basic spaced repetition reviews.",
  },
  {
    question: "Which universities and branches are supported?",
    answer: "TODO(gradpath): confirm university scope. GradPath AI is optimized primarily for GTU (Gujarat Technological University) engineering branches including Computer, Mechanical, Electrical, Civil, and EC.",
  },
  {
    question: "Is my personal and academic data safe?",
    answer: "TODO(gradpath): confirm security protocols. Absolutely. Your data is encrypted in transit and at rest using industry-standard security standards. We never sell student data to third parties.",
  },
  {
    question: "How is GradPath AI different from generic ChatGPT?",
    answer: "Unlike ChatGPT which forgets previous sessions, GradPath AI maintains a persistent memory of your weak areas, analyzes past GTU exam paper patterns (PYQs), and provides structured Spaced Repetition System (SRS) reviews.",
  },
  {
    question: "How fast does customer support respond?",
    answer: "TODO(gradpath): confirm response SLA. We aim to reply to all student support inquiries within 24 hours. Premium subscribers receive priority support.",
  },
];

export default function FAQPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <JsonLd data={faqSchema} />

      <main className="max-w-4xl mx-auto px-4 py-8 w-full">
        <Breadcrumbs items={[{ label: "FAQ" }]} />

        <div className="text-center my-8 space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-sm md:text-base">
            Have questions about GradPath AI? We have answers.
          </p>
          <div className="pt-2">
            <ResponseTimePromise />
          </div>
        </div>

        <div className="my-8">
          <FAQAccordion items={FAQS} />
        </div>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
