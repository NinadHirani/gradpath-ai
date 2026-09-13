"use client";

import React, { useEffect, useState } from "react";
import type { RoadmapTopic, RoadmapUnit, TopicExpansion, WebResource, DifficultyLevel } from "@/lib/copilot-types";
import { renderMathAndText } from "@/lib/copilot-math";
import { DifficultyBadge } from "./copilot-shared-ui";
import { HologramCompass3D } from "./components/HologramCompass3D";
import "./copilot-3d.css";

interface TopicReadingViewProps {
  topic: RoadmapTopic;
  unit: RoadmapUnit;
  topicIndexInUnit: number;
  expansion: TopicExpansion | { loading: true } | undefined;
  onFetchExpansion: () => void;
  onBack: () => void;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
  onUpdateDifficulty: (diff: DifficultyLevel) => void;
  onUpdateTime: (minutes: number) => void;
  onUpdateNotes: (notes: string) => void;
  onGenerateProject?: (topicName: string) => void;
  onToggleCollapse?: () => void;
  isLeftCollapsed?: boolean;
}

export function TopicReadingView(props: TopicReadingViewProps) {
  const {
    topic,
    unit,
    topicIndexInUnit,
    expansion,
    onFetchExpansion,
    onBack,
    onNext,
    onPrev,
    hasNext,
    hasPrev,
    onUpdateDifficulty,
    onUpdateTime,
    onUpdateNotes,
    onGenerateProject,
    onToggleCollapse,
    isLeftCollapsed,
  } = props;

  const [activeTab, setActiveTab] = useState<"overview" | "resources" | "exam">("overview");
  const [celebrating, setCelebrating] = useState(false);
  const [showUnitBanner, setShowUnitBanner] = useState(false);

  useEffect(() => {
    if (!expansion) {
      onFetchExpansion();
    }
  }, [topic.id]);

  const isLoading = !expansion || (expansion as any).loading;
  const hasFailed = (expansion as any)?._failed;

  const handleNextClick = () => {
    setCelebrating(true);

    if (!hasNext) {
      setShowUnitBanner(true);
      setTimeout(() => {
        setCelebrating(false);
        onNext();
      }, 1600);
    } else {
      setTimeout(() => {
        setCelebrating(false);
        onNext();
      }, 700);
    }
  };

  return (
    <div className="copilot-rv-root text-[var(--text-primary)] relative">
      {/* Confetti & Checkmark Celebration Overlay */}
      {celebrating && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="copilot-celebration-burst flex flex-col items-center bg-[var(--bg-elevated)] border border-[var(--accent-purple)]/50 p-6 rounded-2xl shadow-2xl backdrop-blur-md animate-bounce">
            <div className="w-16 h-16 rounded-full bg-[var(--accent-purple)]/20 text-[var(--accent-purple)] flex items-center justify-center text-3xl mb-2">
              ✓
            </div>
            <span className="text-lg font-bold text-[var(--text-primary)]">
              {showUnitBanner ? "🎉 Unit Complete!" : "Topic Completed!"}
            </span>
          </div>
        </div>
      )}

      {/* Top strip: back pill + breadcrumb + progress */}
      <div className="copilot-rv-strip">
        <button onClick={onBack} className="copilot-rv-back">
          &#8592; Road
        </button>
        <div className="copilot-rv-breadcrumb">
          <span>{unit.title}</span>
          <span className="copilot-rv-sep">/</span>
          <span className="copilot-rv-crumb-current">{topic.name}</span>
        </div>
        <div className="copilot-rv-unitprog">
          <div className="copilot-rv-progtrack">
            <div
              className="copilot-rv-progfill"
              style={{ width: `${(topicIndexInUnit / unit.topics.length) * 100}%` }}
            />
          </div>
          <span className="copilot-rv-proglabel">
            Topic {topicIndexInUnit} of {unit.topics.length}
          </span>
        </div>
        {onToggleCollapse && (
          <button
            className="copilot-rv-fs-btn"
            onClick={onToggleCollapse}
            title={isLeftCollapsed ? "Show sidebar" : "Fullscreen reading"}
          >
            {isLeftCollapsed ? "⤡" : "⤢"}
          </button>
        )}
      </div>

      {/* Main Reading View Body */}
      <div className="copilot-reading-body">
        {isLoading && <ReadingSkeleton />}
        {hasFailed && (
          <div className="copilot-error bg-red-500/10 border border-red-500/20 p-6 rounded-xl space-y-4 my-6 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              {(expansion as TopicExpansion).conceptOverview}
            </p>
            <button
              onClick={onFetchExpansion}
              className="px-4 py-2 bg-[var(--accent-purple)] text-white text-xs font-bold rounded-lg hover:bg-[var(--accent-purple)]/90 transition-colors"
            >
              Retry Loading Content
            </button>
          </div>
        )}

        {!isLoading && !hasFailed && expansion && (
          <>
            {/* Header Title & 3D Hologram Compass */}
            <div className="copilot-rv-header flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h1 className="copilot-rv-title">{topic.name}</h1>
                <div className="copilot-rv-meta">
                  <span className="copilot-rv-meta-chip">{unit.title}</span>
                  <span className="copilot-rv-meta-sep">&middot;</span>
                  <DifficultyBadge level={topic.difficulty} />
                  <span className="copilot-rv-meta-sep">&middot;</span>
                  <span className="copilot-rv-meta-chip">&#x23F1; ~{topic.estimatedMinutes} min</span>
                </div>
              </div>
              <HologramCompass3D
                difficulty={topic.difficulty}
                isCompleted={topic.status === "completed"}
                celebrating={celebrating}
              />
            </div>

            {/* Tab Navigation */}
            <div className="copilot-rv-tabs">
              {(["overview", "resources", "exam"] as const).map((tab) => {
                const isSelected = activeTab === tab;
                const resourceCount =
                  (expansion as TopicExpansion).articles.length +
                  (expansion as TopicExpansion).youtubeResources.length +
                  (expansion as TopicExpansion).academicReferences.length;

                return (
                  <button
                    key={tab}
                    className={`copilot-rv-tab ${isSelected ? "active" : ""}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === "overview" && "Overview"}
                    {tab === "resources" && `Resources · ${resourceCount}`}
                    {tab === "exam" && "Exam patterns"}
                  </button>
                );
              })}
            </div>

            {/* Tab Contents */}
            <div className="min-h-[280px] leading-relaxed">
              {activeTab === "overview" && (
                <OverviewTab
                  expansion={expansion as TopicExpansion}
                  topic={topic}
                  onUpdateDifficulty={onUpdateDifficulty}
                  onUpdateTime={onUpdateTime}
                  onUpdateNotes={onUpdateNotes}
                  onGenerateProject={onGenerateProject}
                />
              )}
              {activeTab === "resources" && <ResourcesTab expansion={expansion as TopicExpansion} />}
              {activeTab === "exam" && <ExamTab expansion={expansion as TopicExpansion} />}
            </div>
          </>
        )}

        {/* Footer Navigation */}
        <div className="copilot-rv-nav">
          <button onClick={onPrev} disabled={!hasPrev} className="copilot-rv-prev">
            &#8592; Previous topic
          </button>
          <button className="copilot-rv-next" onClick={handleNextClick}>
            {hasNext ? "Mark complete & continue" : "Mark complete & finish unit"} &#8594;
          </button>
        </div>
      </div>
      {/* /copilot-rv-root */}
    </div>
  );
}

// ============================================================================
// ReadingSkeleton Component
// ============================================================================

function ReadingSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="h-8 bg-[var(--bg-elevated)] rounded-lg w-3/4 animate-pulse" />
      <div className="h-4 bg-[var(--bg-secondary)] rounded-md w-1/2 animate-pulse" />

      <div className="space-y-3 mt-8">
        <div className="h-4 bg-[var(--bg-secondary)] rounded w-full animate-pulse" />
        <div className="h-4 bg-[var(--bg-secondary)] rounded w-full animate-pulse" />
        <div className="h-4 bg-[var(--bg-secondary)] rounded w-5/6 animate-pulse" />
      </div>

      <div className="h-24 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-subtle)] animate-pulse w-full" />
    </div>
  );
}

// ============================================================================
// OverviewTab Component
// ============================================================================

interface OverviewTabProps {
  expansion: TopicExpansion;
  topic: RoadmapTopic;
  onUpdateDifficulty: (diff: DifficultyLevel) => void;
  onUpdateTime: (minutes: number) => void;
  onUpdateNotes: (notes: string) => void;
  onGenerateProject?: (topicName: string) => void;
}

function OverviewTab({
  expansion,
  topic,
  onUpdateDifficulty,
  onUpdateTime,
  onUpdateNotes,
  onGenerateProject,
}: OverviewTabProps) {
  return (
    <div className="copilot-reading-overview space-y-6">
      {/* Description paragraphs */}
      <div className="copilot-concept-overview space-y-4 text-[var(--text-secondary)] text-sm leading-relaxed">
        {expansion.conceptOverview.split("\n").map((p, i) => (
          <p key={i}>{renderMathAndText(p)}</p>
        ))}
      </div>

      {/* Math block */}
      {expansion.mathematicalExplanation && (
        <div className="copilot-math-section mt-6">
          <h4 className="text-xs font-bold text-[var(--text-primary)] mb-2.5 uppercase tracking-wider">
            🧮 Mathematical Explanation
          </h4>
          <div className="copilot-math-content font-mono text-xs bg-[var(--bg-elevated)] p-4 rounded-xl overflow-x-auto border border-[var(--border-subtle)] text-[var(--text-primary)] leading-relaxed">
            {renderMathAndText(expansion.mathematicalExplanation)}
          </div>
        </div>
      )}

      {/* Examples section */}
      {expansion.examples && expansion.examples.length > 0 && (
        <div className="copilot-examples mt-6 space-y-4">
          <h4 className="text-xs font-bold text-[var(--text-primary)] mb-2 uppercase tracking-wider">
            💡 Examples
          </h4>
          <div className="space-y-4">
            {expansion.examples.map((ex, i) => (
              <div key={i} className="pl-4 border-l-2 border-[var(--accent-purple)] py-0.5">
                <span className="text-xs text-[var(--accent-purple)] font-bold block mb-1">
                  Example #{i + 1}
                </span>
                <div className="text-[var(--text-secondary)] text-sm leading-relaxed">
                  {renderMathAndText(ex)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customization controls inside Collapsible Details */}
      <details className="copilot-topic-settings group bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl mt-8 transition-all">
        <summary className="px-4 py-3 cursor-pointer text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-between select-none">
          <span className="flex items-center space-x-2">
            <span>⚙️ Topic Settings & Personal Notes</span>
          </span>
          <span className="text-[var(--text-secondary)] group-open:rotate-180 transition-transform">▼</span>
        </summary>

        <div className="p-4 border-t border-[var(--border-subtle)]/80 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4 border-b border-[var(--border-subtle)]/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">Difficulty:</span>
              <select
                value={topic.difficulty}
                onChange={(e) => onUpdateDifficulty(e.target.value as DifficultyLevel)}
                className="text-xs bg-[var(--bg-input)] border border-[var(--border-default)] rounded px-2.5 py-1 text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[var(--accent-purple)]"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">Est. Time:</span>
              <input
                type="number"
                value={topic.estimatedMinutes}
                onChange={(e) => onUpdateTime(Math.max(1, Number(e.target.value)))}
                className="text-xs w-16 bg-[var(--bg-input)] border border-[var(--border-default)] rounded px-2.5 py-1 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-purple)]"
              />
              <span className="text-xs text-[var(--text-secondary)]">min</span>
            </div>

            {onGenerateProject && (
              <button
                onClick={() => onGenerateProject(topic.name)}
                className="text-xs font-bold bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] border border-[var(--accent-purple)]/50 px-3 py-1.5 rounded-lg hover:bg-[var(--accent-purple)] hover:text-white transition-all flex items-center gap-1.5"
              >
                🛠️ Build Project
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-secondary)] block">Personal Revision Notes:</span>
            <textarea
              value={topic.revisionNotes || ""}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Type your notes, key equations, or revision reminders here..."
              rows={3}
              className="w-full text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-purple)] resize-y leading-relaxed"
            />
          </div>
        </div>
      </details>
    </div>
  );
}

// ============================================================================
// ResourcesTab Component
// ============================================================================

function ResourcesTab({ expansion }: { expansion: TopicExpansion }) {
  return (
    <div className="copilot-reading-resources space-y-6">
      {expansion.articles.length > 0 && (
        <ResourceSection title="📰 Articles" resources={expansion.articles} />
      )}
      {expansion.youtubeResources.length > 0 && (
        <ResourceSection title="🎬 YouTube" resources={expansion.youtubeResources} />
      )}
      {expansion.academicReferences.length > 0 && (
        <ResourceSection title="🎓 Academic References" resources={expansion.academicReferences} />
      )}
      {expansion.articles.length === 0 &&
        expansion.youtubeResources.length === 0 &&
        expansion.academicReferences.length === 0 && (
          <p className="text-sm text-[var(--text-secondary)] italic text-center py-8">
            No verified resources found for this topic.
          </p>
        )}
    </div>
  );
}

function ResourceSection({ title, resources }: { title: string; resources: WebResource[] }) {
  const handleResourceClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    resource: WebResource
  ) => {
    if (resource.verified) return;

    e.preventDefault();
    const confirmed = window.confirm(
      `This link was generated by AI and has not been verified.\n\nURL: ${resource.url}\n\nOpen it anyway?`
    );

    if (confirmed) {
      window.open(resource.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="copilot-resource-section space-y-3">
      <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">{title}</h4>
      <div className="grid gap-3 grid-cols-1">
        {resources.map((r, i) => (
          <a
            key={i}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-purple)]/60 transition-all"
            onClick={(e) => handleResourceClick(e, r)}
          >
            <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 mb-1.5">
              {r.type === "video" || r.type === "playlist" ? "🎬 " : r.type === "academic" ? "🎓 " : "📄 "}
              {r.title}
            </div>
            <div className="text-xs text-[var(--accent-purple)] font-mono truncate mb-2 leading-none">{r.url}</div>
            {r.snippet && <div className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">{r.snippet}</div>}
            {!r.verified && (
              <span className="inline-flex mt-2 items-center gap-1 text-[10px] font-bold text-amber-500 uppercase tracking-wide bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                ⚠️ Unverified
              </span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// ExamTab Component
// ============================================================================

function ExamTab({ expansion }: { expansion: TopicExpansion }) {
  return (
    <div className="copilot-reading-exam space-y-4">
      <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
        📝 Past Year Question Patterns
      </h4>
      <div className="text-gray-300 text-sm leading-relaxed">
        {renderMathAndText(expansion.pastYearPatterns)}
      </div>
    </div>
  );
}
