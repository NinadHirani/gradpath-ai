"use client";

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import type {
  CopilotPipelineState,
  StudyRoadmap,
  RoadmapTopic,
  DifficultyLevel,
  TopicStatus,
} from "@/lib/copilot-types";
import { getTopicState } from "@/lib/copilot-progress";

import { CopilotSearchView } from "./CopilotSearchView";
import { RoadmapMap } from "./RoadmapMap";
import { TopicReadingView } from "./TopicReadingView";

export default function CopilotPage() {
  const [activeReadingTopicId, setActiveReadingTopicId] = useState<string | null>(null);

  // Split-panel layout state
  const [leftPanelWidth, setLeftPanelWidth] = useState(290);     // px
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
  const [openUnitId, setOpenUnitId] = useState<string | null>(null); // which unit's trail is shown

  const dragState = useRef<{ dragging: boolean; startX: number; startWidth: number }>({
    dragging: false, startX: 0, startWidth: 290,
  });

  const [state, setState] = useState<CopilotPipelineState>({
    step: "idle",
    query: "",
    searchResults: [],
    syllabus: null,
    roadmap: null,
    expandedTopics: {},
  });

  // Load subject roadmap by name or get most recent active
  const loadSubjectRoadmap = useCallback(async (subjectName?: string) => {
    try {
      const url = subjectName
        ? `/api/copilot/active?subject=${encodeURIComponent(subjectName)}`
        : "/api/copilot/active";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.roadmap) {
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

          let expandedTopics = {};
          try {
            const expRes = await fetch(
              `/api/copilot/expansions?subject=${encodeURIComponent(data.roadmap.subject)}`
            );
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

          if (data.roadmap.units.length > 0 && data.roadmap.units[0].topics.length > 0) {
            setActiveReadingTopicId(data.roadmap.units[0].topics[0].id);
          }
        }
      }
    } catch (err) {
      console.error("[Copilot] Failed to load subject roadmap:", err);
    }
  }, []);

  // Load initial roadmap on mount
  useEffect(() => {
    loadSubjectRoadmap();
  }, [loadSubjectRoadmap]);

  // Save roadmap changes to DB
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

  // Toggle topic completion status
  const handleToggleTopicStatus = useCallback(
    (topicId: string, forcedStatus?: TopicStatus) => {
      setState((s) => {
        if (!s.roadmap) return s;
        const updatedUnits = s.roadmap.units.map((u) => {
          const updatedTopics = u.topics.map((t) => {
            if (t.id === topicId) {
              const nextStatus =
                forcedStatus || (t.status === "completed" ? "not-started" : "completed");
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
    },
    [saveRoadmap]
  );

  // Update topic difficulty
  const handleUpdateTopicDifficulty = useCallback(
    (topicId: string, diff: DifficultyLevel) => {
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
    },
    [saveRoadmap]
  );

  // Update estimated time
  const handleUpdateTopicTime = useCallback(
    (topicId: string, minutes: number) => {
      setState((s) => {
        if (!s.roadmap) return s;
        const updatedUnits = s.roadmap.units.map((u) => {
          const updatedTopics = u.topics.map((t) => {
            if (t.id === topicId) {
              return { ...t, estimatedMinutes: minutes };
            }
            return t;
          });
          const totalMin = updatedTopics.reduce((sum, t) => sum + t.estimatedMinutes, 0);
          return { ...u, topics: updatedTopics, totalEstimatedMinutes: totalMin };
        });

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
    },
    [saveRoadmap]
  );

  // Update personal notes
  const handleUpdateTopicNotes = useCallback(
    (topicId: string, notes: string) => {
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
    },
    [saveRoadmap]
  );

  // Run search & roadmap pipeline
  const handleSearchSubmit = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setActiveReadingTopicId(null);
    setState((s) => ({
      ...s,
      step: "searching",
      query: searchQuery,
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
        body: JSON.stringify({ query: searchQuery }),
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

      let expandedTopics = {};
      try {
        const expRes = await fetch(
          `/api/copilot/expansions?subject=${encodeURIComponent(data.roadmap.subject)}`
        );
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
        syllabus: data.syllabus,
        roadmap: data.roadmap,
        expandedTopics,
      });

      if (data.roadmap.units.length > 0 && data.roadmap.units[0].topics.length > 0) {
        setActiveReadingTopicId(data.roadmap.units[0].topics[0].id);
      }
    } catch (err: any) {
      setState((s) => ({
        ...s,
        step: "error",
        error: err.message || "Network error",
      }));
    }
  }, []);

  // Fetch topic expansion (deep dive)
  const handleExpandTopic = useCallback(
    async (topic: RoadmapTopic) => {
      if (state.expandedTopics[topic.id] && !(state.expandedTopics[topic.id] as any)?.loading) {
        return;
      }

      setState((s) => ({
        ...s,
        expandedTopics: {
          ...s.expandedTopics,
          [topic.id]: { loading: true } as any,
        },
      }));

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000);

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
                conceptOverview: `Failed to load: ${data.error || "Unknown error"}. Click retry to try again.`,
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
        const errorMsg =
          err.name === "AbortError"
            ? "Request timed out. Click retry to try again."
            : `Network error: ${err.message}. Click retry to try again.`;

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

  // Flattened topic list across all units
  const allTopicsList = useMemo(() => {
    if (!state.roadmap) return [];
    return state.roadmap.units.flatMap((u) =>
      u.topics.map((t) => ({ topic: t, unit: u }))
    );
  }, [state.roadmap]);

  const activeTopicIndex = useMemo(() => {
    if (!activeReadingTopicId) return -1;
    return allTopicsList.findIndex((item) => item.topic.id === activeReadingTopicId);
  }, [allTopicsList, activeReadingTopicId]);

  const activeTopicInfo = useMemo(() => {
    if (activeTopicIndex === -1) return null;
    return allTopicsList[activeTopicIndex];
  }, [allTopicsList, activeTopicIndex]);

  const topicIndexInUnit = useMemo(() => {
    if (!activeTopicInfo) return 1;
    const unitTopics = activeTopicInfo.unit.topics;
    const idx = unitTopics.findIndex((t) => t.id === activeTopicInfo.topic.id);
    return idx !== -1 ? idx + 1 : 1;
  }, [activeTopicInfo]);

  // Resolve active reading topic object
  const activeReadingTopic = useMemo(() => {
    if (!activeReadingTopicId || !state.roadmap) return null;
    for (const unit of state.roadmap.units) {
      const topic = unit.topics.find((t) => t.id === activeReadingTopicId);
      if (topic) return topic;
    }
    return null;
  }, [activeReadingTopicId, state.roadmap]);

  // ── Drag/resize handlers ──
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    dragState.current = { dragging: true, startX: e.clientX, startWidth: leftPanelWidth };
    e.preventDefault();
  }, [leftPanelWidth]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragState.current.dragging) return;
      const delta = e.clientX - dragState.current.startX;
      const next = Math.min(420, Math.max(200, dragState.current.startWidth + delta));
      if (next <= 210) {
        setIsLeftCollapsed(true);
      } else {
        setIsLeftCollapsed(false);
        setLeftPanelWidth(next);
      }
    };
    const onUp = () => { dragState.current.dragging = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const collapseLeft  = useCallback(() => setIsLeftCollapsed(true), []);
  const expandLeft    = useCallback(() => setIsLeftCollapsed(false), []);

  const isLoading = state.step === "searching" || state.step === "parsing" || state.step === "roadmap";

  return (
    <div className={`copilot-split-shell ${activeReadingTopic ? "has-reading" : ""}`}>

      {/* ── LEFT PANEL ── */}
      <div
        className={`copilot-split-left ${isLeftCollapsed ? "collapsed" : ""}`}
        style={{ width: isLeftCollapsed ? 0 : leftPanelWidth }}
      >
        {/* Top bar */}
        <div className="copilot-split-left-top">
          {openUnitId && state.roadmap ? (
            <>
              <div className="copilot-split-back-row">
                <button
                  className="copilot-split-back-btn"
                  onClick={() => setOpenUnitId(null)}
                >
                  &#8592; Road
                </button>
                <div className="copilot-split-unit-info">
                  <div className="copilot-split-unit-title">
                    {state.roadmap.units.find((u) => u.id === openUnitId)?.title}
                  </div>
                  <div className="copilot-split-unit-meta">
                    {(() => {
                      const unit = state.roadmap.units.find((u) => u.id === openUnitId)!;
                      const done = unit.topics.filter((t) => t.status === "completed").length;
                      return `${done} of ${unit.topics.length} topics`;
                    })()}
                  </div>
                </div>
              </div>
              <div className="copilot-split-prog-row">
                <div className="copilot-split-prog-track">
                  <div
                    className="copilot-split-prog-fill"
                    style={{
                      width: `${(() => {
                        const unit = state.roadmap.units.find((u) => u.id === openUnitId)!;
                        const done = unit.topics.filter((t) => t.status === "completed").length;
                        return unit.topics.length > 0 ? (done / unit.topics.length) * 100 : 0;
                      })()}%`,
                    }}
                  />
                </div>
              </div>
            </>
          ) : state.roadmap ? (
            <>
              <div className="copilot-split-subject-row">
                <div className="copilot-split-subject-name">
                  {state.roadmap.subject}
                </div>
                <div className="copilot-split-pct">
                  {(() => {
                    const all = state.roadmap.units.flatMap((u) => u.topics);
                    const done = all.filter((t) => t.status === "completed").length;
                    return all.length > 0 ? Math.round((done / all.length) * 100) : 0;
                  })()}%
                </div>
              </div>
              <div className="copilot-split-prog-row">
                <div className="copilot-split-prog-track">
                  <div
                    className="copilot-split-prog-fill"
                    style={{
                      width: `${(() => {
                        const all = state.roadmap.units.flatMap((u) => u.topics);
                        const done = all.filter((t) => t.status === "completed").length;
                        return all.length > 0 ? (done / all.length) * 100 : 0;
                      })()}%`,
                    }}
                  />
                </div>
                <span className="copilot-split-prog-label">
                  {state.roadmap.units.flatMap((u) => u.topics).filter((t) => t.status === "completed").length}
                  /{state.roadmap.units.flatMap((u) => u.topics).length} topics
                </span>
              </div>
            </>
          ) : null}
        </div>

        {/* Road or Trail */}
        <div className="copilot-split-scroll">
          {state.roadmap && state.step === "done" && (
            openUnitId ? (
              /* Unit Trail */
              <RoadmapMap
                roadmap={state.roadmap}
                onOpenTopic={(topic) => setActiveReadingTopicId(topic.id)}
                mode="trail"
                activeUnitId={openUnitId}
                onBack={() => setOpenUnitId(null)}
              />
            ) : (
              /* Snake Road */
              <RoadmapMap
                roadmap={state.roadmap}
                onOpenTopic={(topic) => setActiveReadingTopicId(topic.id)}
                mode="road"
                onUnitClick={(unitId) => setOpenUnitId(unitId)}
              />
            )
          )}
          {/* No roadmap yet — empty state */}
          {(!state.roadmap || state.step !== "done") && (
            <div className="copilot-split-empty">
              <div className="copilot-split-empty-icon">🗺</div>
              <div className="copilot-split-empty-text">
                Search a subject to generate your roadmap
              </div>
            </div>
          )}
        </div>

        {/* Trail CTA — only when trail is open and there's a current topic */}
        {openUnitId && state.roadmap && (() => {
          const unit = state.roadmap.units.find((u) => u.id === openUnitId)!;
          const allTopics = state.roadmap.units.flatMap((u) => u.topics);
          const nextTopic = unit.topics
            .sort((a, b) => a.recommendedOrder - b.recommendedOrder)
            .find((t) => getTopicState(t, allTopics) === "current");
          return nextTopic ? (
            <div className="copilot-split-cta-row">
              <button
                className="copilot-split-cta"
                onClick={() => setActiveReadingTopicId(nextTopic.id)}
              >
                Continue — {nextTopic.name} &#8594;
              </button>
            </div>
          ) : null;
        })()}

        {/* Bottom tabs */}
        <div className="copilot-split-tabs">
          {[
            { label: "Road Map", icon: "🗺", tab: "road" },
            { label: "Study",    icon: "📖", tab: "study" },
            { label: "Progress", icon: "📊", tab: "progress" },
          ].map(({ label, icon, tab }) => (
            <div key={tab} className={`copilot-split-tab ${!openUnitId && tab === "road" ? "active" : ""}`}>
              <span>{icon}</span>
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* ── RESIZE HANDLE ── */}
      <div
        className="copilot-split-handle"
        onMouseDown={handleResizeStart}
        style={{ display: isLeftCollapsed ? "none" : undefined }}
      >
        <div className="copilot-split-handle-grip">
          <span /><span /><span />
        </div>
        <button
          className="copilot-split-collapse-btn"
          onClick={collapseLeft}
          title="Collapse sidebar"
        >
          &#8249;
        </button>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="copilot-split-right">

        {/* Expand pill — shown only when left is collapsed */}
        {isLeftCollapsed && (
          <button className="copilot-split-expand-btn" onClick={expandLeft} title="Expand sidebar">
            &#8250;
          </button>
        )}

        {/* Reading view strip — shown when a topic is open */}
        {activeReadingTopic && state.roadmap && (
          <div className="copilot-rv-strip">
            <button className="copilot-rv-back" onClick={() => setActiveReadingTopicId(null)}>
              &#8592; Road
            </button>
            <div className="copilot-rv-breadcrumb">
              <span>
                {state.roadmap.units.find((u) => u.id === activeReadingTopic.unitId)?.title}
              </span>
              <span className="copilot-rv-sep">/</span>
              <span className="copilot-rv-crumb-current">{activeReadingTopic.name}</span>
            </div>
            <div className="copilot-rv-unitprog">
              <div className="copilot-rv-progtrack">
                <div
                  className="copilot-rv-progfill"
                  style={{
                    width: `${(() => {
                      const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
                      const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
                      const idx = sorted.findIndex((t) => t.id === activeReadingTopic.id);
                      return ((idx + 1) / sorted.length) * 100;
                    })()}%`,
                  }}
                />
              </div>
              <span className="copilot-rv-proglabel">
                Topic{" "}
                {(() => {
                  const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
                  const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
                  return sorted.findIndex((t) => t.id === activeReadingTopic.id) + 1;
                })()}{" "}
                of{" "}
                {state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!.topics.length}
              </span>
            </div>
            {/* Fullscreen toggle */}
            <button
              className="copilot-rv-fs-btn"
              onClick={isLeftCollapsed ? expandLeft : collapseLeft}
              title={isLeftCollapsed ? "Show sidebar" : "Fullscreen reading"}
            >
              {isLeftCollapsed ? "⤡" : "⤢"}
            </button>
          </div>
        )}

        {/* Home / Search (no active topic) */}
        {!activeReadingTopic && (
          <div className="copilot-split-home">
            <CopilotSearchView
              pipeline={state}
              onSearchSubmit={handleSearchSubmit}
              onSelectSavedSubject={(subj) => {
                loadSubjectRoadmap(subj);
              }}
            />
          </div>
        )}

        {/* Reading view (topic open) */}
        {state.roadmap && state.step === "done" && activeTopicInfo && (
          <TopicReadingView
            topic={activeTopicInfo.topic}
            unit={activeTopicInfo.unit}
            topicIndexInUnit={topicIndexInUnit}
            expansion={state.expandedTopics[activeTopicInfo.topic.id]}
            onFetchExpansion={() => handleExpandTopic(activeTopicInfo.topic)}
            onBack={() => setActiveReadingTopicId(null)}
            onNext={() => {
              handleToggleTopicStatus(activeTopicInfo.topic.id, "completed");
              if (activeTopicIndex < allTopicsList.length - 1) {
                setActiveReadingTopicId(allTopicsList[activeTopicIndex + 1].topic.id);
              }
            }}
            onPrev={() => {
              if (activeTopicIndex > 0) {
                setActiveReadingTopicId(allTopicsList[activeTopicIndex - 1].topic.id);
              }
            }}
            hasNext={activeTopicIndex < allTopicsList.length - 1}
            hasPrev={activeTopicIndex > 0}
            onUpdateDifficulty={(diff) =>
              handleUpdateTopicDifficulty(activeTopicInfo.topic.id, diff)
            }
            onUpdateTime={(minutes) =>
              handleUpdateTopicTime(activeTopicInfo.topic.id, minutes)
            }
            onUpdateNotes={(notes) =>
              handleUpdateTopicNotes(activeTopicInfo.topic.id, notes)
            }
          />
        )}
      </div>
    </div>
  );
}
