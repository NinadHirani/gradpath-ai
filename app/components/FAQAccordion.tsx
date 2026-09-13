"use client";

import React, { useState } from "react";

export interface FAQItem {
  question: string;
  answer: string;
}

export default function FAQAccordion({ items }: { items: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="space-y-3.5 max-w-3xl mx-auto">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={idx}
            className="border border-[var(--color-hairline)] rounded-xl overflow-hidden bg-[var(--color-surface-card)] transition-all shadow-xs"
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              className="w-full text-left p-4 md:p-5 min-h-[52px] flex items-center justify-between font-medium text-sm md:text-base text-[var(--color-ink)] hover:bg-[var(--color-surface-strong)] transition-colors cursor-pointer"
              aria-expanded={isOpen}
            >
              <span className="pr-4 leading-snug">{item.question}</span>
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold bg-[var(--color-surface-strong)] text-[var(--color-primary)] shrink-0 transition-transform">
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <div className="p-4 md:p-5 pt-3 md:pt-4 text-xs md:text-sm text-[var(--color-body)] border-t border-[var(--color-hairline-soft)] leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
