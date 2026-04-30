"use client";

import { useState, useEffect } from "react";

interface EditGoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (goals: { examDate?: string; studyHoursPerDay?: number }) => void;
  onSaved?: () => void;
  initialExamDate?: string;
  initialStudyHours?: number;
  userId?: string;
}

/**
 * EditGoalsModal Component
 * Modal for setting learning goals: exam date and daily study hours
 */
export function EditGoalsModal({
  isOpen,
  onClose,
  onSave,
  onSaved,
  initialExamDate,
  initialStudyHours = 2,
  userId = "anonymous",
}: EditGoalsModalProps) {
  const [examDate, setExamDate] = useState(initialExamDate || "");
  const [studyHours, setStudyHours] = useState(initialStudyHours.toString());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setExamDate(initialExamDate || "");
    setStudyHours(initialStudyHours?.toString() || "2");
  }, [initialExamDate, initialStudyHours, isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    setError("");

    try {
      const goals = {
        examDate: examDate || undefined,
        studyHoursPerDay: studyHours ? parseInt(studyHours) : undefined,
      };

      // Save to profile API
      const response = await fetch(`/api/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          profile: {
            preferences: {
              examDate: goals.examDate,
              dailyStudyHours: goals.studyHoursPerDay,
            }
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save goals");
      }

      onSave?.(goals);
      onSaved?.();
      onClose();
    } catch (err) {
      console.error("Save error:", err);
      setError("Failed to save goals");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 shadow-xl">
        <h2 className="mb-6 text-2xl font-bold text-[var(--text-primary)]">Set Learning Goals</h2>

        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
            Exam Date
          </label>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-blue)] focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)]"
          />
          {examDate && (
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">
              {Math.max(0, Math.ceil((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} days away
            </p>
          )}
        </div>

        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
            Target Study Hours Per Day
          </label>
          <div className="flex items-center gap-4">
            <input
              type="number"
              min="0.5"
              max="12"
              step="0.5"
              value={studyHours}
              onChange={(e) => setStudyHours(e.target.value)}
              className="flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-blue)] focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)]"
            />
            <span className="font-medium text-[var(--text-secondary)]">hours</span>
          </div>
          <div className="mt-2 rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.1)] p-3">
            <p className="text-xs text-[var(--text-secondary)]">
              At {studyHours} hours/day for ~30 days,
              you&apos;ll cover approximately <span className="font-semibold">{Math.floor(parseFloat(studyHours) * 30 * 0.5)}</span> topics
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-[10px] border border-[rgba(168,85,247,0.3)] bg-[rgba(168,85,247,0.12)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Tip:</span> We&apos;ll use this to recommend topics personalized to your pace.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] p-3">
            <p className="text-xs text-[var(--accent-red)]">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 rounded-[6px] border border-[var(--border-subtle)] px-4 py-2 font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-[6px] bg-[var(--accent-blue)] px-4 py-2 font-medium text-white transition hover:brightness-110 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-tertiary)]"
          >
            {saving ? "Saving..." : "Save Goals"}
          </button>
        </div>
      </div>
    </div>
  );
}
