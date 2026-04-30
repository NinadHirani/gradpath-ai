"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Clock, Target, X } from "lucide-react";
import { generateRoadmapPreview, getRoadmapPreviewSummary } from "@/lib/roadmap-preview";
import type { RoadmapUnit } from "@/lib/roadmap-preview";

interface RoadmapPreviewModalProps {
  isOpen: boolean;
  subjects: string[];
  examDate?: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * RoadmapPreviewModal
 * Shows personalized learning roadmap based on selected subjects
 * Includes timeline visualization and topic breakdown
 */
export function RoadmapPreviewModal({
  isOpen,
  subjects,
  examDate,
  onClose,
  onConfirm,
}: RoadmapPreviewModalProps) {
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const roadmaps = useMemo<Record<string, RoadmapUnit[]>>(
    () =>
      subjects.reduce<Record<string, RoadmapUnit[]>>((acc, subject) => {
        acc[subject] = generateRoadmapPreview(subject);
        return acc;
      }, {}),
    [subjects]
  );

  if (!isOpen) return null;

  const daysUntilExam = examDate
    ? Math.ceil((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const totalTopics = Object.values(roadmaps).reduce(
    (sum, units) => sum + units.reduce((s, unit) => s + unit.topics.length, 0),
    0
  );

  const suggestedHoursPerDay = daysUntilExam ? Math.ceil((totalTopics * 2) / daysUntilExam) : 3;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-xl">
        <div className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Your Learning Roadmap</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Personalized curriculum for your selected subjects
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
              aria-label="Close roadmap preview"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
              <p className="mb-1 text-xs text-[var(--text-tertiary)]">Total Topics</p>
              <p className="text-2xl font-bold text-[var(--text-primary)]">{totalTopics}</p>
            </div>
            <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
              <p className="mb-1 text-xs text-[var(--text-tertiary)]">Subjects</p>
              <p className="text-2xl font-bold text-[var(--text-primary)]">{subjects.length}</p>
            </div>
            {daysUntilExam && (
              <div className={`rounded-[10px] border p-3 ${
                daysUntilExam > 60 ? "border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.12)]" :
                daysUntilExam > 30 ? "border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.12)]" :
                "border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.12)]"
              }`}>
                <p className="mb-1 text-xs text-[var(--text-tertiary)]">Days to Exam</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">{daysUntilExam}</p>
              </div>
            )}
          </div>

          {daysUntilExam && (
            <div className="mt-4 rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.1)] p-3">
              <p className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <Clock size={14} className="text-[var(--accent-blue)]" />
                Suggested: <strong>{suggestedHoursPerDay}h/day</strong> to finish {totalTopics} topics in {daysUntilExam} days
              </p>
            </div>
          )}
        </div>

        <div className="p-6 space-y-4">
          {subjects.map((subject) => {
            const units = roadmaps[subject] || [];
            const summary = getRoadmapPreviewSummary(units);
            const isExpanded = expandedSubject === subject;

            return (
              <div
                key={subject}
                className="overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition hover:border-[var(--border-default)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedSubject(isExpanded ? null : subject)}
                  className="flex w-full items-center justify-between p-4 transition-colors hover:bg-[var(--bg-tertiary)]"
                >
                  <div className="text-left">
                    <h3 className="font-semibold text-[var(--text-primary)]">{subject}</h3>
                    <p className="text-xs text-[var(--text-tertiary)]">{summary}</p>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`text-[var(--text-secondary)] transition-transform ${isExpanded ? "rotate-180" : ""}`}
                  />
                </button>

                {isExpanded && (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {units.map((unit, idx) => (
                      <div key={idx} className="p-4 transition-colors hover:bg-[var(--bg-tertiary)]">
                        <h4 className="mb-2 font-medium text-[var(--text-primary)]">{unit.name}</h4>
                        <div className="flex flex-wrap gap-2">
                          {unit.topics.map((topic, topicIdx) => (
                            <span
                              key={topicIdx}
                              className="rounded-full bg-[rgba(16,163,249,0.14)] px-2 py-1 text-xs text-[var(--accent-blue)]"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="mt-6 rounded-[10px] border border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.1)] p-4">
            <h4 className="mb-2 flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Target size={16} className="text-[var(--accent-green)]" />
              Study Tips
            </h4>
            <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
              <li>Start with <strong>Unit 1 fundamentals</strong> before advanced topics.</li>
              <li>Use <strong>Chat</strong> to clarify concepts as you study.</li>
              <li>Practice with <strong>Past Papers</strong> from Unit 3 onwards.</li>
              <li>Review weak areas daily using <strong>Spaced Repetition</strong>.</li>
            </ul>
          </div>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-[6px] border border-[var(--border-subtle)] px-4 py-3 font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
          >
            Go Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-premium flex-1 px-4 py-3"
          >
            Start Studying
          </button>
        </div>
      </div>
    </div>
  );
}
