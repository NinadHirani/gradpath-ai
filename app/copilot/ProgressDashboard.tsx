"use client";

import React, { useState } from "react";
import type { StudyRoadmap, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState } from "@/lib/copilot-progress";

interface ProgressDashboardProps {
  roadmap: StudyRoadmap;
  completedTopics: Set<string>;
  onSelectTopic: (topic: RoadmapTopic) => void;
  onGoToReading: () => void;
}

export function ProgressDashboard({
  roadmap,
  completedTopics,
  onSelectTopic,
  onGoToReading,
}: ProgressDashboardProps) {
  const [showSchedule, setShowSchedule] = useState(true);

  // Overall Statistics
  const allTopics = roadmap.units.flatMap((u) => u.topics);
  const totalTopics = allTopics.length;
  const completedTopicsCount = allTopics.filter((t) => completedTopics.has(t.id)).length;
  const overallPercent = totalTopics > 0 ? Math.round((completedTopicsCount / totalTopics) * 100) : 0;

  const completedUnitsCount = roadmap.units.filter(
    (unit) => getUnitState(unit, completedTopics, roadmap) === "completed"
  ).length;

  // Time calculations
  const remainingMinutes = allTopics
    .filter((t) => !completedTopics.has(t.id))
    .reduce((sum, t) => sum + (t.estimatedMinutes || 30), 0);
  const remainingHours = (remainingMinutes / 60).toFixed(1);

  return (
    <div className="copilot-progress-dashboard max-w-4xl mx-auto py-8 px-4 text-[var(--text-primary)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-6 rounded-2xl backdrop-blur-md shadow-xl">
        <div>
          <div className="flex items-center space-x-2 text-xs font-medium text-[var(--accent-purple)] mb-2">
            <span>{roadmap.university}</span>
            <span>•</span>
            <span>{roadmap.semester}</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-1">{roadmap.subject}</h1>
          <p className="text-xs text-[var(--text-secondary)]">Comprehensive Syllabus & Study Progress</p>
        </div>
        <button
          onClick={onGoToReading}
          className="px-5 py-2.5 bg-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/90 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-purple-900/10 flex items-center justify-center self-start sm:self-center"
        >
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          Continue Learning
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] p-4 rounded-xl">
          <div className="text-xs text-[var(--text-secondary)] mb-1">Overall Progress</div>
          <div className="text-2xl font-extrabold text-emerald-400">{overallPercent}%</div>
          <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1.5 mt-2">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${overallPercent}%` }} />
          </div>
        </div>

        <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] p-4 rounded-xl">
          <div className="text-xs text-[var(--text-secondary)] mb-1">Topics Completed</div>
          <div className="text-2xl font-extrabold text-[var(--accent-blue)]">
            {completedTopicsCount} <span className="text-sm font-normal text-[var(--text-muted)]">/ {totalTopics}</span>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2">{totalTopics - completedTopicsCount} topics remaining</div>
        </div>

        <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] p-4 rounded-xl">
          <div className="text-xs text-[var(--text-secondary)] mb-1">Units Mastered</div>
          <div className="text-2xl font-extrabold text-[var(--accent-purple)]">
            {completedUnitsCount} <span className="text-sm font-normal text-[var(--text-muted)]">/ {roadmap.units.length}</span>
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2">{roadmap.units.length - completedUnitsCount} units remaining</div>
        </div>

        <div className="bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] p-4 rounded-xl">
          <div className="text-xs text-[var(--text-secondary)] mb-1">Time Remaining</div>
          <div className="text-2xl font-extrabold text-amber-400">{remainingHours}h</div>
          <div className="text-xs text-[var(--text-muted)] mt-2">Est. completion time</div>
        </div>
      </div>

      {/* Units Progress Breakdown */}
      <div className="mb-8">
        <h2 className="text-base font-bold text-[var(--text-primary)] mb-4 flex items-center">
          <svg className="w-5 h-5 mr-2 text-[var(--accent-blue)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          Unit Progress Breakdown
        </h2>

        <div className="space-y-3">
          {roadmap.units.map((unit) => {
            const unitTopics = unit.topics;
            const unitCompletedCount = unitTopics.filter((t) => completedTopics.has(t.id)).length;
            const unitPercent = unitTopics.length > 0 ? Math.round((unitCompletedCount / unitTopics.length) * 100) : 0;
            const isDone = unitPercent === 100;
            const firstUncompleted = unitTopics.find((t) => !completedTopics.has(t.id)) || unitTopics[0];

            return (
              <div
                key={unit.id}
                className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-1">
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--accent-blue)]">
                      Unit {unit.unitNumber}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] text-sm">{unit.title}</span>
                    {isDone && (
                      <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 text-xs rounded-full border border-emerald-800">
                        ✓ Complete
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-4 text-xs text-[var(--text-secondary)] mt-2">
                    <span>
                      {unitCompletedCount}/{unitTopics.length} Topics
                    </span>
                    <span>•</span>
                    <span>{unit.totalEstimatedMinutes} mins</span>
                  </div>

                  <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1.5 mt-3 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${isDone ? "bg-emerald-400" : "bg-[var(--accent-blue)]"}`}
                      style={{ width: `${unitPercent}%` }}
                    />
                  </div>
                </div>

                {firstUncompleted && (
                  <button
                    onClick={() => {
                      onSelectTopic(firstUncompleted);
                      onGoToReading();
                    }}
                    className="px-4 py-2 bg-[var(--bg-elevated)] hover:bg-[var(--bg-tertiary)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition-all self-end sm:self-center whitespace-nowrap"
                  >
                    {unitPercent === 0 ? "Start Unit" : isDone ? "Review Unit" : "Continue"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule & Revision Strategy */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center">
            <svg className="w-5 h-5 mr-2 text-[var(--accent-purple)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Study Schedule & Revision Plan
          </h2>
          <button
            onClick={() => setShowSchedule(!showSchedule)}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {showSchedule ? "Hide Schedule" : "Show Schedule"}
          </button>
        </div>

        {roadmap.revisionStrategy && (
          <div className="p-4 bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/20 rounded-xl text-xs text-[var(--text-primary)] mb-6 leading-relaxed">
            <span className="font-semibold text-[var(--accent-purple)] block mb-1">💡 Revision Strategy</span>
            {roadmap.revisionStrategy}
          </div>
        )}

        {showSchedule && roadmap.suggestedSchedule && roadmap.suggestedSchedule.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {roadmap.suggestedSchedule.map((block, i) => (
              <div
                key={i}
                className="p-3.5 bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">{block.label}</div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-medium uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
                      {block.type === "study" && "📚 "}
                      {block.type === "revision" && "🔄 "}
                      {block.type === "practice" && "✏️ "}
                      {block.type}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{block.estimatedMinutes} mins</span>
                  </div>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-3">
                  {block.topicIds.length} topic{block.topicIds.length === 1 ? "" : "s"} scheduled
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
