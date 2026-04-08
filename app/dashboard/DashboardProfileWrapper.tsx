"use client";

import { useState } from "react";
import { ProfileSummary } from "./ProfileSummary";
import { ProfileEditor } from "./ProfileEditor";
import { EditGoalsModal } from "./EditGoalsModal";

interface DashboardProfileWrapperProps {
  userId?: string;
}

/**
 * DashboardProfileWrapper
 * Wraps ProfileSummary with edit button and modal for editing
 * Also includes goals modal
 */
export function DashboardProfileWrapper({ userId = "anonymous" }: DashboardProfileWrapperProps) {
  const [editMode, setEditMode] = useState(false);
  const [goalsModalOpen, setGoalsModalOpen] = useState(false);

  const handleProfileSaved = () => {
    setEditMode(false);
    // Trigger refresh of ProfileSummary
    window.location.reload();
  };

  const handleGoalsSaved = (goals: { examDate?: string; studyHoursPerDay?: number }) => {
    console.log("Goals saved:", goals);
    // TODO: Save to profile once DB is set up
    setGoalsModalOpen(false);
  };

  return (
    <>
      {editMode ? (
        <div className="mb-8 space-y-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Edit Learning Profile</h2>
            <button
              onClick={() => setEditMode(false)}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              ✕ Close
            </button>
          </div>
          <ProfileEditor userId={userId} onSaved={handleProfileSaved} />
        </div>
      ) : (
        <>
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Your Learning Profile</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setGoalsModalOpen(true)}
                  className="text-xs px-3 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-full transition"
                >
                  📅 Set Goals
                </button>
                <button
                  onClick={() => setEditMode(true)}
                  className="text-xs px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-full transition"
                >
                  ✏️ Edit
                </button>
              </div>
            </div>
            <ProfileSummary userId={userId} />
          </section>

          <EditGoalsModal
            isOpen={goalsModalOpen}
            onClose={() => setGoalsModalOpen(false)}
            onSave={handleGoalsSaved}
          />
        </>
      )}
    </>
  );
}
