import React from "react";

const REVIEWS = [
  {
    name: "Rohan Patel",
    role: "3rd Year, Mechanical, GTU",
    quote: "TODO(gradpath): replace with verified reviews. GradPath AI helped me prioritize high-weightage topics for GTU mid-sems.",
    isConfirmedReal: false,
  },
  {
    name: "Priya Sharma",
    role: "4th Year, Computer Engineering, GTU",
    quote: "TODO(gradpath): replace with verified reviews. The PYQ pattern analysis saved me hours of manual paper checking.",
    isConfirmedReal: false,
  },
  {
    name: "Aman Shah",
    role: "2nd Year, Electrical, GTU",
    quote: "TODO(gradpath): replace with verified reviews. Spaced repetition flashcards kept my formulas fresh right before exams.",
    isConfirmedReal: false,
  },
];

export default function Testimonials() {
  return (
    <section className="py-12 bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-6 md:p-10 my-8">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">
          What Students Are Saying
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mt-2 text-sm md:text-base">
          Hear how GradPath AI transforms exam prep across GTU engineering branches.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {REVIEWS.map((review, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between"
          >
            <p className="text-slate-700 dark:text-slate-300 italic text-sm mb-4">
              "{review.quote}"
            </p>
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                {review.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {review.role}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
