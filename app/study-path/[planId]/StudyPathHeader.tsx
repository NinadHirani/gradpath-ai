import React from "react";
import { Calendar, Target, Trophy } from "lucide-react";

interface StudyPathHeaderProps {
  plan: any;
}

export default function StudyPathHeader({ plan }: StudyPathHeaderProps) {
  const daysRemaining = Math.ceil(
    (new Date(plan.exam_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-[var(--shadow-md)]">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(16,163,249,0.1)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-blue)]">
              <Target size={12} />
              Active Plan
            </span>
            <span className="text-xs font-medium text-[var(--text-tertiary)]">• Created {new Date(plan.created_at).toLocaleDateString()}</span>
          </div>
          <h1 className="text-4xl font-bold text-[var(--text-primary)]">{plan.exam_name}</h1>
          <p className="text-[var(--text-secondary)]">Target Grade: <span className="font-bold text-[var(--text-primary)]">{plan.target_grade}</span></p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="flex flex-col items-center justify-center rounded-[12px] bg-[var(--bg-tertiary)] p-4 text-center">
            <Calendar className="mb-1 text-[var(--accent-blue)]" size={20} />
            <span className="text-xl font-bold">{daysRemaining}</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">Days Left</span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-[12px] bg-[var(--bg-tertiary)] p-4 text-center">
            <Trophy className="mb-1 text-[var(--accent-green)]" size={20} />
            <span className="text-xl font-bold">{plan.readiness_score}%</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">Readiness</span>
          </div>
          <div className="hidden flex-col items-center justify-center rounded-[12px] bg-[var(--bg-tertiary)] p-4 text-center sm:flex">
            <div className="mb-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-blue)] text-[10px] text-white">🔥</div>
            <span className="text-xl font-bold">3</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">Streak</span>
          </div>
        </div>
      </div>
    </div>
  );
}
