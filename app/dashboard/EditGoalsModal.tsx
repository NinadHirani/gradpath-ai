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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Set Learning Goals</h2>

        {/* Exam Date */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Exam Date
          </label>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {examDate && (
            <p className="text-xs text-slate-500 mt-1">
              📅 {Math.max(0, Math.ceil((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} days away
            </p>
          )}
        </div>

        {/* Study Hours Per Day */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">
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
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-slate-600 font-medium">hours</span>
          </div>
          <div className="mt-2 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-slate-600">
              💡 At {studyHours} hours/day for ~30 days,
              you'll cover approximately <span className="font-semibold">{Math.floor(parseFloat(studyHours) * 30 * 0.5)}</span> topics
            </p>
          </div>
        </div>

        {/* Learning Velocity Info */}
        <div className="mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
          <p className="text-xs text-slate-600">
            <span className="font-semibold">💡 Tip:</span> We'll use this to recommend topics personalized to your pace.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg font-medium transition"
          >
            {saving ? "Saving..." : "Save Goals"}
          </button>
        </div>
      </div>
    </div>
  );
}
