import React from "react";

const REVIEWS = [
  {
    name: "Rohan Patel",
    role: "3rd Year, Mechanical Engineering",
    quote: "GradPath AI helped me prioritize high-weightage topics for university mid-sems. The PYQ breakdown alone saved me days of guesswork.",
  },
  {
    name: "Priya Sharma",
    role: "4th Year, Computer Engineering",
    quote: "The pattern analysis engine across past exam papers transformed how I prepare. I knew exactly which algorithms were high probability.",
  },
  {
    name: "Aman Shah",
    role: "2nd Year, Electrical Engineering",
    quote: "Spaced repetition active recall kept complex circuits and theorems fresh in my head right until entering the exam hall.",
  },
];

export default function Testimonials() {
  return (
    <section className="py-12 md:py-16 my-8">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
        <h2 className="text-2xl md:text-3xl font-serif font-medium text-[var(--color-ink)] tracking-tight">
          What Students Are Saying
        </h2>
        <p className="text-[var(--color-body)] text-xs sm:text-sm leading-relaxed">
          Hear how GradPath AI transforms study workflows and exam prep across universities.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {REVIEWS.map((review, i) => (
          <div
            key={i}
            className="bg-[var(--color-surface-card)] border border-[var(--color-hairline)] rounded-2xl p-6 md:p-7 shadow-xs flex flex-col justify-between hover:border-[var(--color-primary)]/40 transition-all"
          >
            <p className="text-[var(--color-body)] italic text-xs sm:text-sm mb-5 leading-relaxed">
              &ldquo;{review.quote}&rdquo;
            </p>
            <div className="border-t border-[var(--color-hairline)] pt-3.5">
              <div className="font-serif font-semibold text-[var(--color-ink)] text-sm">
                {review.name}
              </div>
              <div className="text-xs font-medium text-[var(--color-primary)] mt-0.5">
                {review.role}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
