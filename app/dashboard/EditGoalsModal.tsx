"use client";

import { useState } from "react";

interface EditGoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (goals: { examDate?: string; studyHoursPerDay?: number }) => void;
  initialExamDate?: string;
  initialStudyHours?: number;
}

/**
 * EditGoalsModal Component
 * Modal for setting learning goals: exam date and daily study hours
 */
export function EditGoalsModal({
  isOpen,
  onClose,
  onSave,
  initialExamDate,
  initialStudyHours = 2,
}: EditGoalsModalProps) {
  const [examDate, setExamDate] = useState(initialExamDate || "");
  const [studyHours, setStudyHours] = useState(initialStudyHours.toString());
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      onSave({
        examDate: examDate || undefined,
        studyHoursPerDay: studyHours ? parseInt(studyHours) : undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  // Calculate days until exam
  const daysUntilExam = examDate
    ? Math.ceil(
        (new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      )
    : null;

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
          {daysUntilExam !== null && daysUntilExam > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              📅 {daysUntilExam} days away
            </p>
          )}
          {daysUntilExam !== null && daysUntilExam <= 0 && (
            <p className="text-xs text-amber-600 mt-1">
              ⚠️ Exam date has passed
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
              💡 At {studyHours} hours/day for {Math.max(1, daysUntilExam || 30)} days,
              you'll cover ~
              <span className="font-semibold">
                {Math.floor(parseFloat(studyHours) * Math.max(1, daysUntilExam || 30) * 0.5)}
              </span>
              {" "}topics
            </p>
          </div>
        </div>

        {/* Learning Velocity Info */}
        <div className="mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
          <p className="text-xs text-slate-600 mb-2">
            <span className="font-semibold">Learning Pace:</span> If you maintain {studyHours}{" "}
            hours/day focus, the AI will recommend topics based on your velocity.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition"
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
