"use client";

import React, { useState, useEffect } from "react";
import type { CopilotPipelineState } from "@/lib/copilot-types";

interface ActiveRoadmapItem {
  subject: string;
  currentUnit: number;
  totalUnits: number;
  updatedAt: string;
}

interface CopilotSearchViewProps {
  pipeline: CopilotPipelineState;
  onSearchSubmit: (query: string) => void;
  onSelectSavedSubject: (subject: string) => void;
}

const SUGGESTED_SUBJECTS = [
  "Theory of Computation",
  "Data Structures & Algorithms",
  "Operating Systems",
  "Database Management Systems",
  "Computer Networks",
  "Software Engineering",
  "Machine Learning",
  "Discrete Mathematics",
];

export function CopilotSearchView({
  pipeline,
  onSearchSubmit,
  onSelectSavedSubject,
}: CopilotSearchViewProps) {
  const [query, setQuery] = useState("");
  const [savedSubjects, setSavedSubjects] = useState<ActiveRoadmapItem[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  useEffect(() => {
    async function loadSaved() {
      setLoadingSaved(true);
      try {
        const res = await fetch("/api/copilot/roadmaps");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.roadmaps)) {
            setSavedSubjects(data.roadmaps);
          }
        }
      } catch (err) {
        console.error("Failed to load saved roadmaps:", err);
      } finally {
        setLoadingSaved(false);
      }
    }
    loadSaved();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearchSubmit(query.trim());
    }
  };

  const handleChipClick = (subject: string) => {
    setQuery(subject);
    onSearchSubmit(subject);
  };

  const isSearching = pipeline.step !== "idle" && pipeline.step !== "done" && pipeline.step !== "error";

  return (
    <div className="copilot-search-view-container max-w-3xl mx-auto py-12 px-4">
      {/* Hero Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[var(--accent-blue-dim)] border border-[var(--accent-blue)] text-[var(--accent-blue)] text-xs font-medium mb-4">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <span>AI-Powered Academic Assistant</span>
        </div>
        <h1 className="text-4xl font-extrabold text-[var(--text-primary)] tracking-tight mb-3">
          Academic Copilot
        </h1>
        <p className="text-base text-[var(--text-secondary)] max-w-xl mx-auto">
          Search any subject to generate a structured unit-by-unit study roadmap, topic deep dives, web resources, and exam preparation schedule.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="copilot-search-box-card bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-2xl backdrop-blur-md mb-8">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Theory of Computation, Semester 6..."
              disabled={isSearching}
              className="w-full pl-11 pr-4 py-3 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)] focus:ring-1 focus:ring-[var(--accent-blue)] transition-all text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="px-6 py-3 bg-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/90 disabled:opacity-50 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-purple-900/10 flex items-center justify-center min-w-[120px]"
          >
            {isSearching ? (
              <span className="flex items-center space-x-2">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Analyzing...</span>
              </span>
            ) : (
              <span>Generate Roadmap</span>
            )}
          </button>
        </form>

        {/* Pipeline Loading Indicators */}
        {isSearching && (
          <div className="mt-6 p-4 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-subtle)]">
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-blue)] animate-ping" />
              <span className="text-sm font-medium text-[var(--accent-blue)]">
                {pipeline.step === "searching" && "Searching web for official syllabus details..."}
                {pipeline.step === "parsing" && "Extracting units, topics, and subtopics..."}
                {pipeline.step === "roadmap" && "Structuring difficulty curve & preparation schedule..."}
              </span>
            </div>
            <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--accent-blue)] h-full transition-all duration-500"
                style={{
                  width:
                    pipeline.step === "searching"
                      ? "33%"
                      : pipeline.step === "parsing"
                      ? "66%"
                      : "90%",
                }}
              />
            </div>
          </div>
        )}

        {pipeline.step === "error" && (
          <div className="mt-4 p-3 bg-[var(--accent-red-dim)] border border-[var(--accent-red)] rounded-xl text-[var(--accent-red)] text-xs">
            {pipeline.error || "Failed to generate roadmap. Please check your query or try again."}
          </div>
        )}
      </div>

      {/* Suggested Subjects Chips */}
      <div className="mb-10">
        <h2 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
          Popular Subjects
        </h2>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_SUBJECTS.map((subject) => (
            <button
              key={subject}
              onClick={() => handleChipClick(subject)}
              disabled={isSearching}
              className="px-3.5 py-1.5 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all text-left"
            >
              + {subject}
            </button>
          ))}
        </div>
      </div>

      {/* Saved / Recent Subjects */}
      {savedSubjects.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
            Your Saved Subjects
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedSubjects.map((item) => (
              <button
                key={item.subject}
                onClick={() => onSelectSavedSubject(item.subject)}
                className="p-4 bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl text-left transition-all group flex justify-between items-center"
              >
                <div>
                  <div className="font-semibold text-[var(--text-primary)] text-sm group-hover:text-[var(--accent-blue)] transition-colors">
                    {item.subject}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-1">
                    {item.totalUnits} Units • Last updated{" "}
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <svg className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--accent-blue)] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
