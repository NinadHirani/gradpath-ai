"use client";

import React, { useState, useMemo } from "react";
import { Search, X, ChevronDown, ChevronUp } from "lucide-react";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";

export interface FAQItem {
  question: string;
  answer: string;
  category: "Academics & PYQs" | "Study Tools & OCR" | "Account & Billing";
}

export default function FAQClient({ items }: { items: FAQItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const categories = ["All", "Academics & PYQs", "Study Tools & OCR", "Account & Billing"];

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch =
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  return (
    <div className="space-y-8 my-8">
      {/* Search and Category Filter Bar */}
      <div className="space-y-4">
        {/* Search Input */}
        <div className="relative max-w-xl mx-auto">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions by topic, PYQs, or syllabus..."
            className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs sm:text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] hover:text-[var(--color-ink)]"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setOpenIndex(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-[var(--color-primary)] text-white shadow-xs"
                    : "bg-[var(--color-surface-card)] text-[var(--color-body)] border border-[var(--color-hairline)] hover:border-[var(--color-primary)]/40 hover:text-[var(--color-ink)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-3 max-w-3xl mx-auto">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-[var(--color-hairline)] rounded-xl bg-[var(--color-surface-card)]">
            <p className="text-sm text-[var(--color-muted)] font-medium">
              No matching questions found for &quot;{searchQuery}&quot;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="mt-3 text-xs font-semibold text-[var(--color-primary)] hover:underline"
            >
              Reset search filters
            </button>
          </div>
        ) : (
          filteredItems.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="border border-[var(--color-hairline)] rounded-xl overflow-hidden bg-[var(--color-surface-card)] transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between font-medium text-xs sm:text-sm text-[var(--color-ink)] hover:bg-[rgba(130,81,238,0.04)] transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="pr-4 space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-primary)] block">
                      {item.category}
                    </span>
                    <span className="font-semibold leading-snug">{item.question}</span>
                  </div>
                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs bg-[var(--color-surface-strong)] text-[var(--color-body)] shrink-0">
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </button>
                {isOpen && (
                  <div className="p-4 sm:p-5 pt-2 sm:pt-3 text-xs sm:text-sm text-[var(--color-body)] border-t border-[var(--color-hairline)] leading-relaxed bg-[var(--color-canvas)]/30">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
