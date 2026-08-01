"use client";

import React, { useState, useEffect } from "react";
import type { StudyRoadmap, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState, getTopicState } from "@/lib/copilot-progress";
import { DifficultyBadge } from "./copilot-shared-ui";

interface ActiveRoadmapItem {
  subject: string;
  currentUnit: number;
  totalUnits: number;
  updatedAt: string;
}

interface CopilotSidebarProps {
  roadmap: StudyRoadmap;
  activeTopicId: string | null;
  activeView: "map" | "reading" | "progress";
  onSelectTopic: (topic: RoadmapTopic) => void;
  onSelectSubject: (subject: string) => void;
  onNewSubject: () => void;
  onViewMap?: () => void;
  onViewProgress: () => void;
  onViewReading: () => void;
  completedTopics: Set<string>;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function CopilotSidebar({
  roadmap,
  activeTopicId,
  activeView,
  onSelectTopic,
  onSelectSubject,
  onNewSubject,
  onViewMap,
  onViewProgress,
  onViewReading,
  completedTopics,
  collapsed,
  onToggleCollapse,
}: CopilotSidebarProps) {
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [savedSubjects, setSavedSubjects] = useState<ActiveRoadmapItem[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  // Fetch saved subjects list
  useEffect(() => {
    async function fetchSubjects() {
      setLoadingSubjects(true);
      try {
        const res = await fetch("/api/copilot/roadmaps");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.roadmaps)) {
            setSavedSubjects(data.roadmaps);
          }
        }
      } catch (err) {
        console.error("Failed to fetch subjects list:", err);
      } finally {
        setLoadingSubjects(false);
      }
    }
    fetchSubjects();
  }, [roadmap.subject]);

  // Expand unit containing active topic by default
  useEffect(() => {
    if (activeTopicId && roadmap?.units) {
      for (const unit of roadmap.units) {
        if (unit.topics.some((t) => t.id === activeTopicId)) {
          setExpandedUnits((prev) => ({ ...prev, [unit.id]: true }));
          break;
        }
      }
    } else if (roadmap?.units && roadmap.units.length > 0) {
      setExpandedUnits((prev) => ({ ...prev, [roadmap.units[0].id]: true }));
    }
  }, [activeTopicId, roadmap]);

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  };

  const handleDeleteSubject = async (e: React.MouseEvent, subjectToDelete: string) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/copilot/roadmaps", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectToDelete }),
      });
      if (res.ok) {
        setSavedSubjects((prev) => prev.filter((s) => s.subject !== subjectToDelete));
        if (subjectToDelete === roadmap.subject) {
          onNewSubject();
        }
      }
    } catch (err) {
      console.error("Failed to delete subject:", err);
    }
  };

  const allTopics = roadmap.units.flatMap((u) => u.topics);
  const completedCount = allTopics.filter((t) => completedTopics.has(t.id)).length;
  const totalCount = allTopics.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (collapsed) {
    return (
      <aside className="copilot-sidebar-rail">
        <button
          onClick={onToggleCollapse}
          className="copilot-sidebar-collapse-btn"
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>

        <div className="copilot-sidebar-rail-units">
          {roadmap.units.map((unit) => {
            const unitState = getUnitState(unit, completedTopics, roadmap);
            const unitCompletedCount = unit.topics.filter((t) => completedTopics.has(t.id)).length;
            const isCompleted = unitState === "completed";
            const isCurrent = unitState === "current";

            return (
              <button
                key={unit.id}
                onClick={onToggleCollapse}
                className={`copilot-sidebar-rail-dot ${isCompleted ? "completed" : isCurrent ? "current" : ""}`}
                title={`Unit ${unit.unitNumber}: ${unit.title} (${unitCompletedCount}/${unit.topics.length})`}
              >
                <span>{unit.unitNumber}</span>
              </button>
            );
          })}
        </div>

        <div className="copilot-sidebar-rail-footer">
          {onViewMap && (
            <button
              onClick={() => {
                onViewMap();
                onToggleCollapse();
              }}
              className={`copilot-sidebar-rail-action ${activeView === "map" ? "active" : ""}`}
              title="Road Map"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
            </button>
          )}
          <button
            onClick={() => {
              if (activeView !== "reading") onViewReading();
              onToggleCollapse();
            }}
            className={`copilot-sidebar-rail-action ${activeView === "reading" ? "active" : ""}`}
            title="Reading View"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </button>
          <button
            onClick={() => {
              onViewProgress();
              onToggleCollapse();
            }}
            className={`copilot-sidebar-rail-action ${activeView === "progress" ? "active" : ""}`}
            title="Progress Dashboard"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </button>
          <button
            onClick={() => {
              onNewSubject();
              onToggleCollapse();
            }}
            className="copilot-sidebar-rail-action"
            title="New Subject Search"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="copilot-sidebar">
      {/* Header with Subject Selector */}
      <div className="copilot-sidebar-header">
        <div className="copilot-sidebar-subject-container">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="copilot-sidebar-subject-dropdown-trigger"
          >
            <div className="truncate text-left font-semibold text-[var(--text-primary)] text-sm">
              {roadmap.subject}
            </div>
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isDropdownOpen && (
            <div className="copilot-sidebar-dropdown-menu">
              <div className="copilot-sidebar-dropdown-header">Saved Subjects</div>
              {loadingSubjects ? (
                <div className="p-3 text-xs text-[var(--text-muted)]">Loading subjects...</div>
              ) : (
                <>
                  {savedSubjects.map((item) => (
                    <div
                      key={item.subject}
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onSelectSubject(item.subject);
                      }}
                      className={`copilot-sidebar-dropdown-item ${item.subject === roadmap.subject ? "active" : ""}`}
                    >
                      <span className="truncate flex-1">{item.subject}</span>
                      {savedSubjects.length > 1 && (
                        <button
                          onClick={(e) => handleDeleteSubject(e, item.subject)}
                          className="copilot-sidebar-dropdown-delete"
                          title="Delete roadmap"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNewSubject();
                    }}
                    className="copilot-sidebar-dropdown-add"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    + New Subject
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="copilot-sidebar-collapse-btn"
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Overall Progress Bar */}
      <div className="copilot-sidebar-progress">
        <div className="flex justify-between items-center text-xs text-[var(--text-secondary)] mb-1">
          <span>Syllabus Progress</span>
          <span className="font-medium text-[var(--accent-purple)]">{progressPercent}%</span>
        </div>
        <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Units & Topics List */}
      <div className="copilot-sidebar-content">
        {roadmap.units.map((unit) => {
          const isExpanded = !!expandedUnits[unit.id];
          const unitState = getUnitState(unit, completedTopics, roadmap);
          const unitCompletedCount = unit.topics.filter((t) => completedTopics.has(t.id)).length;

          return (
            <div key={unit.id} className="copilot-sidebar-unit-group">
              <button
                onClick={() => toggleUnit(unit.id)}
                className={`copilot-sidebar-unit-header ${unitState}`}
              >
                <div className="flex items-center space-x-2 truncate">
                  <span className="copilot-sidebar-unit-num">{unit.unitNumber}</span>
                  <span className="truncate font-medium text-sm text-[var(--text-primary)]">
                    {unit.title}
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    {unitCompletedCount}/{unit.topics.length}
                  </span>
                  <svg
                    className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {isExpanded && (
                <div className="copilot-sidebar-topic-list">
                  {unit.topics.map((topic) => {
                    const state = getTopicState(topic, completedTopics, roadmap);
                    const isActive = topic.id === activeTopicId && activeView === "reading";

                    return (
                      <button
                        key={topic.id}
                        onClick={() => {
                          onSelectTopic(topic);
                          if (activeView !== "reading") onViewReading();
                        }}
                        className={`copilot-sidebar-topic-item ${isActive ? "active" : ""} ${state}`}
                      >
                        <div className="copilot-sidebar-topic-icon">
                          {state === "completed" ? (
                            <svg className="w-4 h-4 text-[var(--accent-purple)]" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          ) : state === "locked" ? (
                            <svg className="w-3.5 h-3.5 text-[var(--text-muted)]" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                            </svg>
                          ) : isActive ? (
                            <span className="w-2 h-2 rounded-full bg-[var(--accent-purple)] animate-ping" />
                          ) : (
                            <span className="w-2 h-2 rounded-full border border-[var(--border-default)]" />
                          )}
                        </div>

                        <div className="copilot-sidebar-topic-info">
                          <span className="copilot-sidebar-topic-title">{topic.name}</span>
                          <div className="copilot-sidebar-topic-meta">
                            <DifficultyBadge level={topic.difficulty} />
                            <span>{topic.estimatedMinutes}m</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Nav */}
      <div className="copilot-sidebar-footer">
        {onViewMap && (
          <button
            onClick={onViewMap}
            className={`copilot-sidebar-footer-btn ${activeView === "map" ? "active" : ""}`}
          >
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            Road Map
          </button>
        )}
        <button
          onClick={onViewReading}
          className={`copilot-sidebar-footer-btn ${activeView === "reading" ? "active" : ""}`}
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          Study
        </button>
        <button
          onClick={onViewProgress}
          className={`copilot-sidebar-footer-btn ${activeView === "progress" ? "active" : ""}`}
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Progress
        </button>
      </div>
    </aside>
  );
}
