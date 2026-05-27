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
  const [isAnonymous, setIsAnonymous] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`/api/profile?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
        }

        // Check if user is anonymous
        const authRes = await fetch('/api/auth/me');
        if (authRes.ok) {
          const authData = await authRes.json();
          setIsAnonymous(authData.isAnonymous || false);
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
      {isAnonymous && (
        <div className="mb-6 p-4 rounded-xl border border-[var(--accent-blue)] bg-[rgba(16,163,249,0.05)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">👋</span>
            <div>
              <h4 className="text-sm font-semibold text-[var(--accent-blue)]">You're in Guest Mode</h4>
              <p className="text-xs text-[var(--text-secondary)]">Your progress won't be saved after you leave.</p>
            </div>
          </div>
          <button 
            onClick={() => window.location.href = '/auth/signup'}
            className="px-4 py-1.5 bg-[var(--accent-blue)] text-white text-xs font-semibold rounded-full hover:brightness-110 transition-all"
          >
            Create Account
          </button>
        </div>
      )}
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
