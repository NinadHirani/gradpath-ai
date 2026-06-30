"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import type {
  CopilotPipelineState,
  StudyRoadmap,
  RoadmapUnit,
  RoadmapTopic,
  TopicExpansion,
  WebResource,
  DifficultyLevel,
  TopicStatus,
} from "@/lib/copilot-types";
import { renderMathAndText } from "@/lib/copilot-math";
import { RoadmapMap } from "./RoadmapMap";
import { TopicReadingView } from "./TopicReadingView";

// ============================================================================
// Main Copilot Page
// ============================================================================

export default function CopilotPage() {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<CopilotPipelineState>({
    step: "idle",
    query: "",
    searchResults: [],
    syllabus: null,
    roadmap: null,
    expandedTopics: {},
  });
  const [activeReadingTopicId, setActiveReadingTopicId] = useState<string | null>(null);

  const activeReadingTopic = useMemo(() => {
    if (!state.roadmap || !activeReadingTopicId) return null;
    for (const unit of state.roadmap.units) {
      const topic = unit.topics.find((t) => t.id === activeReadingTopicId);
      if (topic) return topic;
    }
    return null;
  }, [state.roadmap, activeReadingTopicId]);

  // ---- Load active roadmap on mount ----
  useEffect(() => {
    async function loadActiveRoadmap() {
      try {
        const res = await fetch("/api/copilot/active");
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.roadmap) {
            // Reconstruct syllabus structure from active roadmap
            const syllabus = {
              subject: data.roadmap.subject,
              university: data.roadmap.university,
              semester: data.roadmap.semester,
              units: data.roadmap.units.map((u: any) => ({
                id: u.id,
                unitNumber: u.unitNumber,
                title: u.title,
                topics: u.topics.map((t: any) => ({
                  id: t.id,
                  name: t.name,
                  subtopics: t.subtopics,
                })),
              })),
              totalTopics: data.roadmap.units.reduce((acc: number, u: any) => acc + u.topics.length, 0),
            };

            // Load cached expansions for the subject
            let expandedTopics = {};
            try {
              const expRes = await fetch(`/api/copilot/expansions?subject=${encodeURIComponent(data.roadmap.subject)}`);
              if (expRes.ok) {
                const expData = await expRes.json();
                if (expData.success && expData.expansions) {
                  expandedTopics = expData.expansions;
                }
              }
            } catch (err) {
              console.error("[Copilot] Failed to load cached expansions:", err);
            }

            setState({
              step: "done",
              query: data.roadmap.subject,
              searchResults: [],
              syllabus,
              roadmap: data.roadmap,
              expandedTopics,
            });
          }
        }
      } catch (err) {
        console.error("[Copilot] Failed to load active roadmap:", err);
      }
    }
    loadActiveRoadmap();
  }, []);

  // ---- Save roadmap changes to DB ----
  const saveRoadmap = useCallback(async (updatedRoadmap: StudyRoadmap) => {
    try {
      await fetch("/api/copilot/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmap: updatedRoadmap }),
      });
    } catch (e) {
      console.error("[Copilot] Failed to save updated roadmap:", e);
    }
  }, []);

  // ---- Topic customization handlers ----
  const handleToggleTopicStatus = useCallback((topicId: string) => {
    setState((s) => {
      if (!s.roadmap) return s;
      const updatedUnits = s.roadmap.units.map((u) => {
        const updatedTopics = u.topics.map((t) => {
          if (t.id === topicId) {
            const nextStatus = (t.status === "completed" ? "not-started" : "completed") as TopicStatus;
            return { ...t, status: nextStatus };
          }
          return t;
        });
        return { ...u, topics: updatedTopics };
      });
      const updatedRoadmap = { ...s.roadmap, units: updatedUnits };
      saveRoadmap(updatedRoadmap);
      return { ...s, roadmap: updatedRoadmap };
    });
  }, [saveRoadmap]);

  const handleUpdateTopicDifficulty = useCallback((topicId: string, diff: DifficultyLevel) => {
    setState((s) => {
      if (!s.roadmap) return s;
      const updatedUnits = s.roadmap.units.map((u) => {
        const updatedTopics = u.topics.map((t) => {
          if (t.id === topicId) {
            return { ...t, difficulty: diff };
          }
          return t;
        });
        return { ...u, topics: updatedTopics };
      });
      const updatedRoadmap = { ...s.roadmap, units: updatedUnits };
      saveRoadmap(updatedRoadmap);
      return { ...s, roadmap: updatedRoadmap };
    });
  }, [saveRoadmap]);

  const handleUpdateTopicTime = useCallback((topicId: string, minutes: number) => {
    setState((s) => {
      if (!s.roadmap) return s;
      const updatedUnits = s.roadmap.units.map((u) => {
        const updatedTopics = u.topics.map((t) => {
          if (t.id === topicId) {
            return { ...t, estimatedMinutes: minutes };
          }
          return t;
        });
        
        // Recalculate unit total minutes
        const totalMin = updatedTopics.reduce((sum, t) => sum + t.estimatedMinutes, 0);
        return { ...u, topics: updatedTopics, totalEstimatedMinutes: totalMin };
      });
      
      // Recalculate total estimated hours
      const totalMinutes = updatedUnits.reduce((sum, u) => sum + u.totalEstimatedMinutes, 0);
      const totalHours = Math.round(totalMinutes / 60);

      const updatedRoadmap = {
        ...s.roadmap,
        units: updatedUnits,
        totalEstimatedHours: totalHours,
      };
      saveRoadmap(updatedRoadmap);
      return { ...s, roadmap: updatedRoadmap };
    });
  }, [saveRoadmap]);

  const handleUpdateTopicNotes = useCallback((topicId: string, notes: string) => {
    setState((s) => {
      if (!s.roadmap) return s;
      const updatedUnits = s.roadmap.units.map((u) => {
        const updatedTopics = u.topics.map((t) => {
          if (t.id === topicId) {
            return { ...t, revisionNotes: notes };
          }
          return t;
        });
        return { ...u, topics: updatedTopics };
      });
      const updatedRoadmap = { ...s.roadmap, units: updatedUnits };
      saveRoadmap(updatedRoadmap);
      return { ...s, roadmap: updatedRoadmap };
    });
  }, [saveRoadmap]);

  // ---- Run full pipeline ----
  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) return;

    setActiveReadingTopicId(null);
    setState((s) => ({
      ...s,
      step: "searching",
      query: q,
      searchResults: [],
      syllabus: null,
      roadmap: null,
      expandedTopics: {},
      error: undefined,
    }));

    try {
      const res = await fetch("/api/copilot/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });

      const data = await res.json();

      if (!data.success) {
        setState((s) => ({
          ...s,
          step: "error",
          error: data.error || "Search failed",
        }));
        return;
      }

      // Load cached expansions for the subject
      let expandedTopics = {};
      try {
        const expRes = await fetch(`/api/copilot/expansions?subject=${encodeURIComponent(data.roadmap.subject)}`);
        if (expRes.ok) {
          const expData = await expRes.json();
          if (expData.success && expData.expansions) {
            expandedTopics = expData.expansions;
          }
        }
      } catch (err) {
        console.error("[Copilot] Failed to load cached expansions:", err);
      }

      setState((s) => ({
        ...s,
        step: "done",
        syllabus: data.syllabus,
        roadmap: data.roadmap,
        expandedTopics,
      }));
    } catch (err: any) {
      setState((s) => ({
        ...s,
        step: "error",
        error: err.message || "Network error",
      }));
    }
  }, [query]);

  // ---- Expand a topic ----
  const handleExpand = useCallback(
    async (topic: RoadmapTopic) => {
      if (state.expandedTopics[topic.id] && !(state.expandedTopics[topic.id] as any)?.loading) return; // Already expanded

      setState((s) => ({
        ...s,
        expandedTopics: {
          ...s.expandedTopics,
          [topic.id]: { loading: true } as any,
        },
      }));

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000); // 60s timeout

        const res = await fetch("/api/copilot/expand", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic,
            subject: state.syllabus?.subject || state.query,
            university: state.syllabus?.university || "",
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        const data = await res.json();

        if (data.success) {
          setState((s) => ({
            ...s,
            expandedTopics: {
              ...s.expandedTopics,
              [topic.id]: data.expansion,
            },
          }));
        } else {
          setState((s) => ({
            ...s,
            expandedTopics: {
              ...s.expandedTopics,
              [topic.id]: {
                topicId: topic.id,
                topicName: topic.name,
                conceptOverview: `Failed to load: ${data.error || "Unknown error"}. Click the topic again to retry.`,
                examples: [],
                pastYearPatterns: "",
                articles: [],
                youtubeResources: [],
                academicReferences: [],
                generatedAt: new Date().toISOString(),
                _failed: true,
              } as any,
            },
          }));
        }
      } catch (err: any) {
        const errorMsg = err.name === "AbortError"
          ? "Request timed out. Click the topic again to retry."
          : `Network error: ${err.message}. Click the topic again to retry.`;

        setState((s) => ({
          ...s,
          expandedTopics: {
            ...s.expandedTopics,
            [topic.id]: {
              topicId: topic.id,
              topicName: topic.name,
              conceptOverview: errorMsg,
              examples: [],
              pastYearPatterns: "",
              articles: [],
              youtubeResources: [],
              academicReferences: [],
              generatedAt: new Date().toISOString(),
              _failed: true,
            } as any,
          },
        }));
      }
    },
    [state.expandedTopics, state.syllabus, state.query]
  );

  // ---- Build a practical project ----
  const [activeProject, setActiveProject] = useState<any>(null);
  const [isGeneratingProject, setIsGeneratingProject] = useState(false);

  const handleGenerateProject = useCallback(async (topicName: string) => {
    setIsGeneratingProject(true);
    setActiveProject(null);
    try {
      const res = await fetch("/api/copilot/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topicName, subject: state.syllabus?.subject || "" }),
      });
      const data = await res.json();
      if (data.success) {
        setActiveProject(data.project);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingProject(false);
    }
  }, [state.syllabus]);

  const isLoading = state.step === "searching" || state.step === "parsing" || state.step === "roadmap";

  return (
    <main className="main-content container-premium section-spacing">
      {/* Hero + Search */}
      {!activeReadingTopic && (
        <>
          <div className="hero-section copilot-hero-pb">
            <h1 className="hero-title copilot-hero-title">
              AI Academic Copilot
            </h1>
            <p className="hero-subtitle copilot-hero-subtitle">
              Enter a subject query like <strong>&quot;TOC, Semester 6, your university&quot;</strong> — the system will find the official syllabus,
              build a study roadmap, and let you deep-dive into each topic with real resources.
            </p>
          </div>

          {/* Search Bar */}
          <div className="copilot-search-bar">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="e.g., TOC, Semester 6, your university"
              className="copilot-search-input"
              disabled={isLoading}
            />
            <button
              onClick={handleSearch}
              disabled={isLoading || !query.trim()}
              className="copilot-search-btn"
            >
              {isLoading ? (
                <span className="copilot-spinner" />
              ) : (
                "🔍 Search & Build Roadmap"
              )}
            </button>
          </div>
        </>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="copilot-loading">
          <div className="copilot-loading-bar" />
          <p className="copilot-loading-text">
            {state.step === "searching" && "🔎 Analyzing your query and generating syllabus from academic knowledge..."}
            {state.step === "parsing" && "📄 Structuring syllabus into units, topics and subtopics..."}
            {state.step === "roadmap" && "🗺️ Building personalized study roadmap..."}
          </p>
          <p className="copilot-loading-hint">
            This may take 15-30 seconds — generating comprehensive syllabus data
          </p>
        </div>
      )}

      {/* Error */}
      {state.step === "error" && (
        <div className="copilot-error">
          <span>❌</span>
          <div>
            <strong>Something went wrong</strong>
            <p>{state.error}</p>
          </div>
        </div>
      )}

      {/* Syllabus Info */}
      {state.syllabus && state.step === "done" && !activeReadingTopic && (
        <SyllabusHeader syllabus={state.syllabus} roadmap={state.roadmap!} />
      )}

      {/* Topic Reading View */}
      {state.roadmap && state.step === "done" && activeReadingTopic && (
        <TopicReadingView
          topic={activeReadingTopic}
          unit={state.roadmap.units.find((u) => u.id === activeReadingTopic.unitId)!}
          topicIndexInUnit={
            [...state.roadmap.units
              .find((u) => u.id === activeReadingTopic.unitId)!
              .topics]
              .sort((a, b) => a.recommendedOrder - b.recommendedOrder)
              .findIndex((t) => t.id === activeReadingTopic.id) + 1
          }
          expansion={state.expandedTopics[activeReadingTopic.id]}
          onFetchExpansion={() => handleExpand(activeReadingTopic)}
          onBack={() => setActiveReadingTopicId(null)}
          onNext={() => {
            // Mark complete
            if (activeReadingTopic.status !== "completed") {
              handleToggleTopicStatus(activeReadingTopic.id);
            }
            // Advance to next topic in the unit
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sortedTopics = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sortedTopics.findIndex((t) => t.id === activeReadingTopic.id);
            if (idx < sortedTopics.length - 1) {
              setActiveReadingTopicId(sortedTopics[idx + 1].id);
            } else {
              setActiveReadingTopicId(null); // Back to roadmap
            }
          }}
          onPrev={() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sortedTopics = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sortedTopics.findIndex((t) => t.id === activeReadingTopic.id);
            if (idx > 0) {
              setActiveReadingTopicId(sortedTopics[idx - 1].id);
            }
          }}
          hasNext={(() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sortedTopics = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sortedTopics.findIndex((t) => t.id === activeReadingTopic.id);
            return idx < sortedTopics.length - 1;
          })()}
          hasPrev={(() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sortedTopics = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sortedTopics.findIndex((t) => t.id === activeReadingTopic.id);
            return idx > 0;
          })()}
          onUpdateDifficulty={(diff) => handleUpdateTopicDifficulty(activeReadingTopic.id, diff)}
          onUpdateTime={(min) => handleUpdateTopicTime(activeReadingTopic.id, min)}
          onUpdateNotes={(notes) => handleUpdateTopicNotes(activeReadingTopic.id, notes)}
          onGenerateProject={handleGenerateProject}
        />
      )}

      {/* Roadmap Map */}
      {state.roadmap && state.step === "done" && !activeReadingTopic && (
        <RoadmapMap
          roadmap={state.roadmap}
          onOpenTopic={(topic) => setActiveReadingTopicId(topic.id)}
        />
      )}

      {/* Project Modal */}
      {(isGeneratingProject || activeProject) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl animate-in rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 shadow-2xl zoom-in duration-300">
            <button
              onClick={() => { setActiveProject(null); setIsGeneratingProject(false); }}
              className="absolute right-4 top-4 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >Close</button>

            {isGeneratingProject ? (
              <div className="py-12 flex flex-col items-center">
                <div className="mb-6 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-blue)] border-t-transparent"></div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">Designing Your Project...</h3>
                <p className="mt-2 text-center text-[var(--text-secondary)]">
                  We&apos;re mapping theoretical concepts to a hands-on technical challenge.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl font-bold">🛠️</span>
                  <div>
                    <h2 className="text-2xl font-bold">{activeProject.title}</h2>
                    <div className="flex gap-2 mt-1">
                      <span className="rounded bg-[rgba(16,163,249,0.14)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                        {activeProject.difficulty}
                      </span>
                      <span className="rounded bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        {activeProject.estimatedHours} Hours
                      </span>
                    </div>
                  </div>
                </div>

                <p className="leading-relaxed text-[var(--text-secondary)]">
                  {activeProject.description}
                </p>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--accent-blue)]">Tech Stack</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeProject.techStack.map((s: string) => (
                        <span key={s} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-tertiary)] px-2 py-1 text-xs text-[var(--text-secondary)]">{s}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--accent-blue)]">Key Learning</h4>
                    <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                      {activeProject.learningObjectives.map((o: string) => (
                        <li key={o}>• {o}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--accent-blue)]">Implementation Steps</h4>
                  <div className="space-y-3">
                    {activeProject.steps.map((step: string, i: number) => (
                      <div key={i} className="flex gap-3 items-start">
                        <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[var(--accent-blue)] text-[10px] font-bold text-white">
                          {i + 1}
                        </span>
                        <p className="text-sm text-[var(--text-secondary)]">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Schedule */}
      {state.roadmap &&
        state.roadmap.suggestedSchedule.length > 0 &&
        state.step === "done" &&
        !activeReadingTopic && (
          <ScheduleView roadmap={state.roadmap} />
        )}
    </main>
  );
}

// ============================================================================
// Syllabus Header
// ============================================================================

function SyllabusHeader({
  syllabus,
  roadmap,
}: {
  syllabus: CopilotPipelineState["syllabus"];
  roadmap: StudyRoadmap;
}) {
  if (!syllabus) return null;

  const allTopics = roadmap.units.flatMap(u => u.topics);
  const completedCount = allTopics.filter(t => t.status === "completed").length;
  const totalCount = allTopics.length;

  const remainingMin = allTopics
    .filter(t => t.status !== "completed")
    .reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const remainingHours = Math.round(remainingMin / 60 * 10) / 10;

  return (
    <div className="copilot-syllabus-header">
      <div className="copilot-syllabus-meta">
        <h2>{syllabus.subject}</h2>
        <div className="copilot-syllabus-tags">
          <span className="copilot-tag copilot-tag-blue">{syllabus.university}</span>
          <span className="copilot-tag copilot-tag-purple">{syllabus.semester}</span>
          {syllabus.subjectCode && (
            <span className="copilot-tag copilot-tag-green">{syllabus.subjectCode}</span>
          )}
        </div>
      </div>
      <div className="copilot-stats-row">
        <StatCard label="Units" value={syllabus.units.length} icon="📦" />
        <StatCard label="Topics Done" value={`${completedCount}/${totalCount}`} icon="✅" />
        <StatCard label="Remaining Hours" value={`${remainingHours}h`} icon="⏱️" />
        <StatCard label="Schedule" value={`${roadmap.suggestedSchedule.length} days`} icon="📅" />
      </div>
      {roadmap.revisionStrategy && (
        <div className="copilot-revision-strategy">
          <strong>📋 Revision Strategy:</strong> {roadmap.revisionStrategy}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: string }) {
  return (
    <div className="copilot-stat-card">
      <span className="copilot-stat-icon">{icon}</span>
      <span className="copilot-stat-value">{value}</span>
      <span className="copilot-stat-label">{label}</span>
    </div>
  );
}

// ============================================================================
// Utility Components
// ============================================================================

export function DifficultyBadge({ level }: { level: DifficultyLevel }) {
  const colors: Record<DifficultyLevel, string> = {
    easy: "copilot-diff-easy",
    medium: "copilot-diff-medium",
    hard: "copilot-diff-hard",
  };
  return <span className={`copilot-diff-badge ${colors[level]}`}>{level}</span>;
}

// ============================================================================
// Schedule View
// ============================================================================

function ScheduleView({ roadmap }: { roadmap: StudyRoadmap }) {
  const [showSchedule, setShowSchedule] = useState(false);

  return (
    <div className="copilot-schedule">
      <button
        className="copilot-schedule-toggle"
        onClick={() => setShowSchedule(!showSchedule)}
      >
        {showSchedule ? "▼" : "▶"} 📅 Suggested Study Schedule ({roadmap.suggestedSchedule.length} days)
      </button>
      {showSchedule && (
        <div className="copilot-schedule-grid">
          {roadmap.suggestedSchedule.map((block, i) => (
            <div
              key={i}
              className={`copilot-schedule-block copilot-schedule-${block.type}`}
            >
              <div className="copilot-schedule-day">{block.label}</div>
              <div className="copilot-schedule-type">
                {block.type === "study" && "📚"}
                {block.type === "revision" && "🔄"}
                {block.type === "practice" && "✏️"}
                {" "}{block.type}
              </div>
              <div className="copilot-schedule-time">{block.estimatedMinutes} min</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
