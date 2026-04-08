"use client";

import { useState } from "react";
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
  const [roadmaps, setRoadmaps] = useState<Record<string, RoadmapUnit[]>>({});

  // Generate roadmaps on first render
  if (isOpen && Object.keys(roadmaps).length === 0) {
    const newRoadmaps: Record<string, RoadmapUnit[]> = {};
    subjects.forEach((subject) => {
      newRoadmaps[subject] = generateRoadmapPreview(subject);
    });
    setRoadmaps(newRoadmaps);
  }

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
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end animate-in fade-in">
      <div className="bg-white w-full max-h-[90vh] rounded-t-2xl overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-50 to-indigo-50 border-b p-6 z-10">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">📚 Your Learning Roadmap</h2>
              <p className="text-sm text-slate-600 mt-1">Personalized curriculum for your selected subjects</p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500 mb-1">Total Topics</p>
              <p className="text-2xl font-bold text-slate-900">{totalTopics}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500 mb-1">Subjects</p>
              <p className="text-2xl font-bold text-slate-900">{subjects.length}</p>
            </div>
            {daysUntilExam && (
              <div className={`rounded-lg p-3 border ${
                daysUntilExam > 60 ? 'bg-green-50 border-green-200' :
                daysUntilExam > 30 ? 'bg-amber-50 border-amber-200' :
                'bg-red-50 border-red-200'
              }`}>
                <p className="text-xs text-slate-500 mb-1">Days to Exam</p>
                <p className="text-2xl font-bold text-slate-900">{daysUntilExam}</p>
              </div>
            )}
          </div>

          {/* Suggested Study Plan */}
          {daysUntilExam && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-900 font-medium">
                💡 Suggested: <strong>{suggestedHoursPerDay}h/day</strong> to finish {totalTopics} topics in {daysUntilExam} days
              </p>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {subjects.map((subject) => {
            const units = roadmaps[subject] || [];
            const summary = getRoadmapPreviewSummary(units);
            const isExpanded = expandedSubject === subject;

            return (
              <div key={subject} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                {/* Subject Header */}
                <button
                  onClick={() => setExpandedSubject(isExpanded ? null : subject)}
                  className="w-full p-4 bg-slate-50 hover:bg-slate-100 flex justify-between items-center transition-colors"
                >
                  <div className="text-left">
                    <h3 className="font-semibold text-slate-900">{subject}</h3>
                    <p className="text-xs text-slate-500">{summary}</p>
                  </div>
                  <span className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>

                {/* Units List */}
                {isExpanded && (
                  <div className="divide-y">
                    {units.map((unit, idx) => (
                      <div key={idx} className="p-4 bg-white hover:bg-slate-50 transition-colors">
                        <h4 className="font-medium text-slate-900 mb-2">{unit.name}</h4>
                        <div className="flex flex-wrap gap-2">
                          {unit.topics.map((topic, topicIdx) => (
                            <span
                              key={topicIdx}
                              className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full"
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

          {/* Study Tips */}
          <div className="p-4 bg-green-50 rounded-lg border border-green-200 mt-6">
            <h4 className="font-semibold text-green-900 mb-2">📝 Study Tips:</h4>
            <ul className="text-sm text-green-800 space-y-1">
              <li>✓ Start with <strong>Unit 1 fundamentals</strong> before diving into advanced topics</li>
              <li>✓ Use the <strong>Chat</strong> to clarify concepts as you study</li>
              <li>✓ Practice with <strong>Past Papers</strong> from Unit 3 onwards</li>
              <li>✓ Review weak areas daily using <strong>Spaced Repetition</strong></li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t p-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium"
          >
            Go Back
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Let's Go! 🚀
          </button>
        </div>
      </div>
    </div>
  );
}
