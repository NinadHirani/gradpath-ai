"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Target, ChevronRight, Zap, Trophy } from "lucide-react";

export default function StudyPathWidget() {
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlan();
  }, []);

  const fetchPlan = async () => {
    try {
      const res = await fetch('/api/study/plan');
      const data = await res.json();
      setPlan(data.plan);
      setLoading(false);
    } catch (e) {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="h-40 animate-pulse rounded-[16px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)]" />
  );

  if (!plan) {
    return (
      <Link 
        href="/study-path/setup"
        className="group relative block overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-sm transition-all hover:border-[var(--accent-blue)] hover:shadow-md"
      >
        <div className="absolute right-0 top-0 -mr-4 -mt-4 h-24 w-24 rounded-full bg-[rgba(16,163,249,0.05)] transition-all group-hover:scale-110" />
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[rgba(16,163,249,0.1)] text-[var(--accent-blue)]">
              <Target size={20} />
            </div>
            <h3 className="text-lg font-bold">Create Study Path</h3>
            <p className="text-sm text-[var(--text-secondary)]">Set a goal and get an AI-powered day-by-day plan.</p>
          </div>
          <ChevronRight size={20} className="text-[var(--text-tertiary)] group-hover:text-[var(--accent-blue)]" />
        </div>
      </Link>
    );
  }

  const daysRemaining = Math.max(0, Math.ceil(
    (new Date(plan.exam_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  ));

  return (
    <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[rgba(16,163,249,0.1)] text-[var(--accent-blue)]">
            <Zap size={14} />
          </span>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">Study Path</h3>
        </div>
        <Link 
          href={`/study-path/${plan.id}`}
          className="text-xs font-bold text-[var(--accent-blue)] hover:underline"
        >
          View Full Plan
        </Link>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xl font-bold">{plan.exam_name}</h4>
            <p className="text-xs text-[var(--text-tertiary)]">{daysRemaining} days remaining</p>
          </div>
          <div className="flex items-center gap-2">
             <div className="flex flex-col items-end">
                <span className="text-xl font-bold text-[var(--accent-blue)]">{plan.readiness_score}%</span>
                <span className="text-[8px] font-bold uppercase tracking-tighter text-[var(--text-tertiary)]">Readiness</span>
             </div>
             <div className="relative h-12 w-12">
                <svg className="h-full w-full" viewBox="0 0 36 36">
                  <path
                    className="stroke-[var(--bg-tertiary)] fill-none"
                    strokeWidth="3"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="stroke-[var(--accent-blue)] fill-none transition-all duration-1000"
                    strokeWidth="3"
                    strokeDasharray={`${plan.readiness_score}, 100`}
                    strokeLinecap="round"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
             </div>
          </div>
        </div>

        <Link 
          href={`/study-path/${plan.id}/today`}
          className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--accent-blue)] py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] hover:shadow-lg"
        >
          Start Today's Session
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}
