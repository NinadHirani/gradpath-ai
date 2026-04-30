"use client";

import { useState, useEffect } from "react";
import { ProfileSummary } from "./ProfileSummary";
import { ProfileEditor } from "./ProfileEditor";
import { EditGoalsModal } from "./EditGoalsModal";
import type { UserProfileData } from "@/lib/user-profile-json";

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
  const [refreshKey, setRefreshKey] = useState(0);
  const [profile, setProfile] = useState<UserProfileData | null>(null);

  useEffect(() => {
    // Load profile to get initial goals
    const loadProfile = async () => {
      try {
        const response = await fetch(`/api/profile?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    };
    loadProfile();
  }, [userId]);

  const handleProfileSaved = () => {
    setEditMode(false);
    // Trigger re-render of ProfileSummary by changing key
    setRefreshKey(prev => prev + 1);
  };

  const handleGoalsSaved = () => {
    setGoalsModalOpen(false);
    // Refresh profile data
    setRefreshKey(prev => prev + 1);
  };

  return (
    <>
      {editMode ? (
        <div className="mb-8 space-y-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Edit Learning Profile</h2>
            <button
              onClick={() => setEditMode(false)}
              className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
          </div>
          <ProfileEditor userId={userId} onSaved={handleProfileSaved} />
        </div>
      ) : (
        <>
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Your Learning Profile</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setGoalsModalOpen(true)}
                  className="rounded-full border border-[rgba(168,85,247,0.3)] bg-[rgba(168,85,247,0.12)] px-3 py-1 text-xs text-[var(--accent-purple)] transition hover:bg-[rgba(168,85,247,0.18)]"
                >
                  Set Goals
                </button>
                <button
                  onClick={() => setEditMode(true)}
                  className="rounded-full border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.12)] px-3 py-1 text-xs text-[var(--accent-blue)] transition hover:bg-[rgba(16,163,249,0.18)]"
                >
                  Edit
                </button>
              </div>
            </div>
            <ProfileSummary key={refreshKey} userId={userId} />
          </section>

          <EditGoalsModal
            isOpen={goalsModalOpen}
            onClose={() => setGoalsModalOpen(false)}
            onSaved={handleGoalsSaved}
            initialExamDate={profile?.preferences?.examDate}
            initialStudyHours={profile?.preferences?.dailyStudyHours}
            userId={userId}
          />
        </>
      )}
    </>
  );
}
