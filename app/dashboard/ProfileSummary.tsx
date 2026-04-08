"use client";

import { useEffect, useState } from "react";
import type { UserProfileData } from "@/lib/user-profile-json";

interface ProfileSummaryProps {
  userId?: string;
}

/**
 * ProfileSummary Component
 * Displays AI-detected strengths, weaknesses, and learning insights
 */
export function ProfileSummary({ userId = "anonymous" }: ProfileSummaryProps) {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch(`/api/profile?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data);

          // Format last updated time
          if (data.lastUpdated) {
            const date = new Date(data.lastUpdated);
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();
            const diffMins = Math.floor(diffMs / 60000);

            if (diffMins < 1) {
              setLastUpdated("just now");
            } else if (diffMins < 60) {
              setLastUpdated(`${diffMins}m ago`);
            } else {
              const diffHours = Math.floor(diffMins / 60);
              setLastUpdated(`${diffHours}h ago`);
            }
          }
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();

    // Refresh every 5 minutes
    const interval = setInterval(loadProfile, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [userId]);

  if (loading) {
    return (
      <div className="rounded-lg border-2 border-slate-200 bg-slate-50 p-6 animate-pulse">
        <div className="h-4 bg-slate-300 rounded w-32 mb-4"></div>
        <div className="space-y-2">
          <div className="h-3 bg-slate-300 rounded w-full"></div>
          <div className="h-3 bg-slate-300 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!profile || (!profile.strongAreas?.length && !profile.weakAreas?.length)) {
    return (
      <div className="rounded-lg border-2 border-slate-200 bg-slate-50 p-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">🧠</span>
          <h3 className="text-sm font-medium text-slate-600">AI Learning Profile</h3>
        </div>
        <p className="text-sm text-slate-600">
          Start chatting to build your learning profile. The AI will learn your strengths and weaknesses.
        </p>
      </div>
    );
  }

  const strengths = profile.strongAreas?.slice(0, 3) || [];
  const weaknesses = profile.weakAreas?.slice(0, 3) || [];
  const learningPace = profile.preferences?.dashboardInsights?.learningVelocity || "stable";

  return (
    <div className="rounded-lg border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧠</span>
          <div>
            <h3 className="text-sm font-medium text-slate-600">AI Learning Profile</h3>
            <p className="text-xs text-slate-500">Updated {lastUpdated}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Strengths */}
        {strengths.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm">✅</span>
              <h4 className="text-xs font-semibold text-green-700">Strengths</h4>
            </div>
            <ul className="space-y-1">
              {strengths.map((strength, idx) => (
                <li key={idx} className="text-sm text-slate-700 bg-white bg-opacity-50 px-2 py-1 rounded">
                  {strength}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Weaknesses */}
        {weaknesses.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm">⚠️</span>
              <h4 className="text-xs font-semibold text-amber-700">Areas to Improve</h4>
            </div>
            <ul className="space-y-1">
              {weaknesses.map((weakness, idx) => (
                <li key={idx} className="text-sm text-slate-700 bg-white bg-opacity-50 px-2 py-1 rounded">
                  {weakness}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Learning Pace */}
      <div className="mt-4 pt-4 border-t border-blue-200">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-600">Learning Pace</span>
          <div className="flex items-center gap-1">
            {learningPace === "up" && <span className="text-green-600">📈 Increasing</span>}
            {learningPace === "down" && <span className="text-amber-600">📉 Slowing</span>}
            {learningPace === "stable" && <span className="text-slate-600">→ Stable</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
