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
      <div className="animate-pulse rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
        <div className="mb-4 h-4 w-32 rounded bg-[var(--bg-tertiary)]"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] p-6">
        <p className="text-[var(--accent-red)]">Failed to load profile</p>
      </div>
    );
  }

  const weakAreas = profile.weakAreas || [];
  const strongAreas = profile.strongAreas || [];

  return (
    <div className="space-y-6">
      <div className="rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.1)] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-[var(--accent-amber)]">Areas to Improve</h3>
        </div>

        <div className="mb-4 space-y-2">
          {weakAreas.map((area, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="text-sm text-[var(--text-secondary)]">{area}</span>
              <button
                onClick={() => removeWeakArea(area)}
                className="rounded px-2 py-1 text-xs text-[var(--accent-red)] transition hover:bg-[rgba(239,68,68,0.12)]"
              >
                Remove
              </button>
            </div>
          ))}
          {weakAreas.length === 0 && (
            <p className="text-sm italic text-[var(--text-tertiary)]">No weak areas tracked yet</p>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a topic you want to improve..."
            value={newWeakArea}
            onChange={(e) => setNewWeakArea(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addWeakArea()}
            className="flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-amber)]"
          />
          <button
            onClick={addWeakArea}
            disabled={!newWeakArea.trim() || weakAreas.length >= 15}
            className="rounded-[6px] bg-[var(--accent-amber)] px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-tertiary)]"
          >
            Add
          </button>
        </div>
        {weakAreas.length >= 15 && (
          <p className="mt-2 text-xs text-[var(--accent-amber)]">Maximum 15 weak areas reached</p>
        )}
      </div>

      <div className="rounded-[10px] border border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.1)] p-6">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-[var(--accent-green)]">Strengths</h3>
        </div>

        <div className="mb-4 space-y-2">
          {strongAreas.map((area, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="text-sm text-[var(--text-secondary)]">{area}</span>
              <button
                onClick={() => removeStrongArea(area)}
                className="rounded px-2 py-1 text-xs text-[var(--accent-red)] transition hover:bg-[rgba(239,68,68,0.12)]"
              >
                Remove
              </button>
            </div>
          ))}
          {strongAreas.length === 0 && (
            <p className="text-sm italic text-[var(--text-tertiary)]">No strengths tracked yet</p>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a topic you're strong in..."
            value={newStrongArea}
            onChange={(e) => setNewStrongArea(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addStrongArea()}
            className="flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-green)]"
          />
          <button
            onClick={addStrongArea}
            disabled={!newStrongArea.trim() || strongAreas.length >= 15}
            className="rounded-[6px] bg-[var(--accent-green)] px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-tertiary)]"
          >
            Add
          </button>
        </div>
        {strongAreas.length >= 15 && (
          <p className="mt-2 text-xs text-[var(--accent-green)]">Maximum 15 strengths reached</p>
        )}
      </div>

      {error && (
        <div className="rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] p-4">
          <p className="text-sm text-[var(--accent-red)]">{error}</p>
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button
          onClick={() => loadProfile()}
          className="rounded-[6px] border border-[var(--border-subtle)] px-4 py-2 font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
        >
          Cancel
        </button>
        <button
          onClick={saveProfile}
          disabled={saving}
          className="rounded-[6px] bg-[var(--accent-blue)] px-6 py-2 font-medium text-white transition hover:brightness-110 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-tertiary)]"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
