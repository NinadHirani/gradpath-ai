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
  description: "Find answers to common questions about GradPath AI features, pricing, syllabus coverage, data safety, and student support.",
};

const FAQS = [
  {
    question: "Is GradPath AI free to use?",
    answer: "Yes! GradPath AI offers a generous Free tier that includes daily study sessions, document uploads, and basic spaced repetition reviews to support all students.",
  },
  {
    question: "Which universities and subjects are supported?",
    answer: "GradPath AI is a global academic platform supporting university curricula worldwide across engineering, computer science, physical sciences, mathematics, business, and humanities.",
  },
  {
    question: "Is my personal and academic data safe?",
    answer: "Absolutely. Your data is encrypted in transit and at rest using enterprise-grade security standards. We never sell student data or academic records to third parties.",
  },
  {
    question: "How is GradPath AI different from generic chatbots?",
    answer: "Unlike generic chatbots that reset after each session, GradPath AI maintains a persistent memory of your learning velocity, analyzes past exam paper patterns (PYQs), and creates structured Spaced Repetition System (SRS) reviews tailored to your syllabus.",
  },
  {
    question: "How fast does customer support respond?",
    answer: "We reply to all student support inquiries within 24 hours. Premium subscribers receive priority support response channels.",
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
    <div className="min-h-screen flex flex-col justify-between bg-[var(--color-canvas)]">
      <JsonLd data={faqSchema} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-16 w-full">
        <Breadcrumbs items={[{ label: "FAQ" }]} />

        <div className="text-center my-10 md:my-14 space-y-4">
          <h1 className="text-3xl md:text-5xl font-serif font-medium text-[var(--color-ink)] tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-[var(--color-body)] max-w-xl mx-auto text-sm md:text-base leading-relaxed">
            Everything you need to know about GradPath AI, academic roadmaps, and personalized study tools.
          </p>
          <div className="pt-2">
            <ResponseTimePromise />
          </div>
        </div>

        <div className="my-8 md:my-12">
          <FAQAccordion items={FAQS} />
        </div>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
