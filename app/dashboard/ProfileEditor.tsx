"use client";

import { useState, useEffect } from "react";
import type { UserProfileData } from "@/lib/user-profile-json";

interface ProfileEditorProps {
  userId?: string;
  onSaved?: () => void;
}

/**
 * ProfileEditor Component
 * Allows students to manually add/remove weak and strong areas
 * Also shows and allows editing of learning goals
 */
export function ProfileEditor({ userId = "anonymous", onSaved }: ProfileEditorProps) {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>("");

  const [newWeakArea, setNewWeakArea] = useState("");
  const [newStrongArea, setNewStrongArea] = useState("");

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    try {
      const response = await fetch(`/api/profile?userId=${userId}`);
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    if (!profile) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          profile,
        }),
      });

      if (response.ok) {
        setProfile(await response.json());
        onSaved?.();
      } else {
        setError("Failed to save profile");
      }
    } catch (err) {
      console.error("Save error:", err);
      setError("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const addWeakArea = () => {
    if (!newWeakArea.trim() || !profile) return;

    const weakAreas = profile.weakAreas || [];
    if (!weakAreas.includes(newWeakArea) && weakAreas.length < 15) {
      setProfile({
        ...profile,
        weakAreas: [...weakAreas, newWeakArea],
      });
      setNewWeakArea("");
    }
  };

  const removeWeakArea = (area: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      weakAreas: (profile.weakAreas || []).filter(a => a !== area),
    });
  };

  const addStrongArea = () => {
    if (!newStrongArea.trim() || !profile) return;

    const strongAreas = profile.strongAreas || [];
    if (!strongAreas.includes(newStrongArea) && strongAreas.length < 15) {
      setProfile({
        ...profile,
        strongAreas: [...strongAreas, newStrongArea],
      });
      setNewStrongArea("");
    }
  };

  const removeStrongArea = (area: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      strongAreas: (profile.strongAreas || []).filter(a => a !== area),
    });
  };

  if (loading) {
    return (
      <div className="rounded-lg border-2 border-slate-200 bg-slate-50 p-6 animate-pulse">
        <div className="h-4 bg-slate-300 rounded w-32 mb-4"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-lg border-2 border-red-200 bg-red-50 p-6">
        <p className="text-red-600">Failed to load profile</p>
      </div>
    );
  }

  const weakAreas = profile.weakAreas || [];
  const strongAreas = profile.strongAreas || [];

  return (
    <div className="space-y-6">
      {/* Weak Areas Editor */}
      <div className="rounded-lg border-2 border-amber-200 bg-amber-50 p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">⚠️</span>
          <h3 className="text-lg font-semibold text-amber-900">Areas to Improve</h3>
        </div>

        {/* List of weak areas */}
        <div className="mb-4 space-y-2">
          {weakAreas.map((area, idx) => (
            <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg">
              <span className="text-sm text-slate-700">{area}</span>
              <button
                onClick={() => removeWeakArea(area)}
                className="text-xs px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded transition"
              >
                Remove
              </button>
            </div>
          ))}
          {weakAreas.length === 0 && (
            <p className="text-sm text-slate-500 italic">No weak areas tracked yet</p>
          )}
        </div>

        {/* Add new weak area */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a topic you want to improve..."
            value={newWeakArea}
            onChange={(e) => setNewWeakArea(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addWeakArea()}
            className="flex-1 px-3 py-2 border border-amber-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            onClick={addWeakArea}
            disabled={!newWeakArea.trim() || weakAreas.length >= 15}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium transition"
          >
            Add
          </button>
        </div>
        {weakAreas.length >= 15 && (
          <p className="text-xs text-amber-600 mt-2">Maximum 15 weak areas reached</p>
        )}
      </div>

      {/* Strong Areas Editor */}
      <div className="rounded-lg border-2 border-green-200 bg-green-50 p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">✅</span>
          <h3 className="text-lg font-semibold text-green-900">Strengths</h3>
        </div>

        {/* List of strong areas */}
        <div className="mb-4 space-y-2">
          {strongAreas.map((area, idx) => (
            <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg">
              <span className="text-sm text-slate-700">{area}</span>
              <button
                onClick={() => removeStrongArea(area)}
                className="text-xs px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded transition"
              >
                Remove
              </button>
            </div>
          ))}
          {strongAreas.length === 0 && (
            <p className="text-sm text-slate-500 italic">No strengths tracked yet</p>
          )}
        </div>

        {/* Add new strong area */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a topic you're strong in..."
            value={newStrongArea}
            onChange={(e) => setNewStrongArea(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addStrongArea()}
            className="flex-1 px-3 py-2 border border-green-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={addStrongArea}
            disabled={!newStrongArea.trim() || strongAreas.length >= 15}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium transition"
          >
            Add
          </button>
        </div>
        {strongAreas.length >= 15 && (
          <p className="text-xs text-green-600 mt-2">Maximum 15 strengths reached</p>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-lg border-2 border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Save button */}
      <div className="flex justify-end gap-3">
        <button
          onClick={() => loadProfile()}
          className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition"
        >
          Cancel
        </button>
        <button
          onClick={saveProfile}
          disabled={saving}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg font-medium transition"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
