import React from "react";
import type { Metadata } from "next";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";
import JsonLd from "@/app/components/JsonLd";
import FAQClient, { FAQItem } from "./FAQClient";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Find clear answers to common questions about GradPath AI engineering syllabus coverage, PYQ analysis, spaced repetition, and student accounts.",
};

const FAQS: FAQItem[] = [
  {
    category: "Academics & PYQs",
    question: "Which universities and engineering branches are supported?",
    answer: "GradPath AI is tuned specifically for engineering and technical university curricula, featuring deep indexing for Gujarat Technological University (GTU) syllabi and degree branches including Computer Engineering, Information Technology, Mechanical, Electrical, Civil, and EC.",
  },
  {
    category: "Academics & PYQs",
    question: "How does the past paper (PYQ) intelligence work?",
    answer: "Our indexing engine clusters 5 years of university examination papers (both Summer and Winter exam cycles) by syllabus module. It calculates question recurrence frequencies and mark distributions so you prioritize topics with the highest exam probability.",
  },
  {
    category: "Study Tools & OCR",
    question: "Can I upload my own handwritten notes and question paper PDFs?",
    answer: "Yes. You can upload PDF documents, scanned lecture notes, and textbook excerpts. The document processing pipeline performs optical character recognition (OCR) to extract mathematical equations, derivations, and theory definitions into reviewable flashcards.",
  },
  {
    category: "Study Tools & OCR",
    question: "How does the spaced repetition review system function?",
    answer: "The platform uses an automated Leitner spaced repetition framework. Review intervals are calibrated based on your recall accuracy during revision drills, testing you at 1-day, 3-day, and 7-day intervals before exam week.",
  },
  {
    category: "Account & Billing",
    question: "Is GradPath AI free to use?",
    answer: "Yes. Registered students have free access to essential study roadmaps, standard document uploads, and daily practice sessions. Full 5-year PYQ archives and unlimited copilot queries are available under flexible paid plans.",
  },
  {
    category: "Account & Billing",
    question: "How do cancellations and subscription renewals work?",
    answer: "Payments are processed securely through certified payment gateways including Razorpay. You can cancel your subscription renewal anytime from your account settings with zero cancellation fees or lock-ins.",
  },
  {
    category: "Account & Billing",
    question: "How can I contact student support if I encounter a problem?",
    answer: "Our academic support team responds to student inquiries within 24 hours. You can send a message directly through our Contact page or email us at support@gradpath.ai.",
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
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <JsonLd data={faqSchema} />

      <main className="page-container-content w-full">
        <Breadcrumbs items={[{ label: "FAQ" }]} />

        <header className="page-hero-header">
          <h1 className="page-hero-title">
            Frequently Asked Questions
          </h1>
          <p className="page-hero-subtitle">
            Direct answers regarding syllabus coverage, past paper analysis, active recall flashcards, and student accounts.
          </p>
          <div className="pt-4 flex justify-center">
            <ResponseTimePromise />
          </div>
        </header>

        <FAQClient items={FAQS} />
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
