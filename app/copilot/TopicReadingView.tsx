"use client";

import React, { useEffect, useState } from "react";
import type { RoadmapTopic, RoadmapUnit, TopicExpansion, WebResource, DifficultyLevel } from "@/lib/copilot-types";
import { renderMathAndText } from "@/lib/copilot-math";
import { DifficultyBadge } from "./page";

interface TopicReadingViewProps {
  topic: RoadmapTopic;
  unit: RoadmapUnit;
  topicIndexInUnit: number; // 1-based, for "Topic 3 of 6"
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
  } = props;

  const [activeTab, setActiveTab] = useState<"overview" | "resources" | "exam">("overview");

  useEffect(() => {
    if (!expansion) {
      onFetchExpansion();
    }
  }, [topic.id]);

  const isLoading = !expansion || (expansion as any).loading;
  const hasFailed = (expansion as any)?._failed;

  return (
    <div className="copilot-reading-view w-full max-w-[560px] mx-auto px-4 py-6">
      {/* Progress & Back Bar */}
      <div className="copilot-reading-progressbar flex items-center gap-4 py-3 border-b border-[var(--border-subtle)] mb-6">
        <button 
          onClick={onBack} 
          aria-label="Back to roadmap"
          className="p-1.5 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors text-[var(--text-primary)] font-bold text-lg leading-none"
        >
          &larr;
        </button>
        <div className="copilot-reading-track flex-1 h-1.5 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
          <div
            className="copilot-reading-fill h-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${(topicIndexInUnit / unit.topics.length) * 100}%` }}
          />
        </div>
        <span className="text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap">
          Topic {topicIndexInUnit} of {unit.topics.length}
        </span>
      </div>

      <div className="copilot-reading-body">
        {isLoading && <ReadingSkeleton />}
        {hasFailed && (
          <div className="copilot-error bg-red-500/10 border border-red-500/20 p-6 rounded-xl space-y-4 my-6 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              {(expansion as TopicExpansion).conceptOverview}
            </p>
            <button 
              onClick={onFetchExpansion}
              className="px-4 py-2 bg-[var(--accent-primary)] text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity"
            >
              Retry Loading Content
            </button>
          </div>
        )}

        {!isLoading && !hasFailed && expansion && (
          <>
            {/* Tabs */}
            <div className="copilot-reading-tabs flex gap-1.5 overflow-x-auto pb-2 border-b border-[var(--border-subtle)]">
              {(["overview", "resources", "exam"] as const).map((tab) => {
                const isSelected = activeTab === tab;
                const resourceCount =
                  (expansion as TopicExpansion).articles.length +
                  (expansion as TopicExpansion).youtubeResources.length +
                  (expansion as TopicExpansion).academicReferences.length;

                return (
                  <button
                    key={tab}
                    className={`copilot-reading-tab text-xs font-bold px-4 py-2 rounded-lg transition-all ${
                      isSelected
                        ? "bg-[var(--accent-purple-dim)] text-[var(--accent-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
                    }`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === "overview" && "Overview"}
                    {tab === "resources" && `Resources \u00b7 ${resourceCount}`}
                    {tab === "exam" && "Exam patterns"}
                  </button>
                );
              })}
            </div>

            {/* Title & Metadata */}
            <div className="my-6">
              <h1 className="copilot-reading-title text-2xl font-bold text-[var(--text-primary)] mb-2">
                {topic.name}
              </h1>
              <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                <span>{unit.title}</span>
                <span>&middot;</span>
                <DifficultyBadge level={topic.difficulty} />
                <span>&middot;</span>
                <span className="font-mono">~{topic.estimatedMinutes} min</span>
              </div>
            </div>

            {/* Tab Contents */}
            <div className="min-h-[250px] leading-relaxed">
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

        {/* Navigation buttons */}
        <div className="copilot-reading-nav flex justify-between items-center gap-4 mt-8 pt-6 border-t border-[var(--border-subtle)]">
          <button
            onClick={onPrev}
            disabled={!hasPrev}
            className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            &larr; Previous topic
          </button>
          <button
            className="copilot-reading-cta px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--color-canvas)] text-xs font-bold hover:opacity-90 transition-opacity"
            onClick={onNext}
          >
            {hasNext ? "Mark complete & continue" : "Mark complete & finish unit"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ReadingSkeleton Component
// ============================================================================

function ReadingSkeleton() {
  return (
    <div className="space-y-6 py-4">
      {/* Title */}
      <div className="h-7 bg-[var(--border-subtle)] rounded-lg w-3/4 skeleton-animate" />
      {/* Meta info */}
      <div className="h-4 bg-[var(--border-subtle)] rounded-md w-1/2 skeleton-animate" />
      
      {/* Main content blocks */}
      <div className="space-y-3 pt-4">
        <div className="h-4 bg-[var(--border-subtle)] rounded w-full skeleton-animate" />
        <div className="h-4 bg-[var(--border-subtle)] rounded w-full skeleton-animate" />
        <div className="h-4 bg-[var(--border-subtle)] rounded w-5/6 skeleton-animate" />
      </div>
      
      {/* Math box block */}
      <div className="h-20 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-subtle)] skeleton-animate w-full" />
      
      <div className="space-y-3">
        <div className="h-4 bg-[var(--border-subtle)] rounded w-full skeleton-animate" />
        <div className="h-4 bg-[var(--border-subtle)] rounded w-4/5 skeleton-animate" />
      </div>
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
      <div className="copilot-concept-overview space-y-4 text-[var(--text-secondary)] text-[14.5px] leading-relaxed">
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
          <div className="copilot-math-content font-mono text-[13px] bg-[var(--bg-tertiary)] p-4 rounded-xl overflow-x-auto border border-[var(--border-subtle)] text-[var(--text-secondary)] leading-relaxed">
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
              <div key={i} className="pl-4 border-l-2 border-[var(--accent-primary)] py-0.5">
                <span className="text-[11px] text-[var(--accent-primary)] font-bold block mb-1">
                  Example #{i + 1}
                </span>
                <div className="text-[var(--text-secondary)] text-[14px] leading-relaxed">
                  {renderMathAndText(ex)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customization controls inside Reading View */}
      <div className="copilot-reading-controls p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-4 mt-8 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-4 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--text-secondary)]">Difficulty:</span>
            <select
              value={topic.difficulty}
              onChange={(e) => onUpdateDifficulty(e.target.value as DifficultyLevel)}
              className="text-xs bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[var(--accent-primary)]"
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
              className="text-xs w-16 bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <span className="text-xs text-[var(--text-tertiary)]">min</span>
          </div>

          {onGenerateProject && (
            <button
              onClick={() => onGenerateProject(topic.name)}
              className="text-xs font-bold bg-[var(--accent-purple-dim)] text-[var(--accent-primary)] border border-transparent px-3 py-1.5 rounded-lg hover:bg-[var(--accent-primary)] hover:text-white transition-all flex items-center gap-1.5"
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
            rows={2}
            className="w-full text-xs bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] resize-y leading-relaxed"
          />
        </div>
      </div>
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
          <p className="text-sm text-[var(--text-tertiary)] italic text-center py-8">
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
            className="block p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition-all"
            onClick={(e) => handleResourceClick(e, r)}
          >
            <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 mb-1.5">
              {r.type === "video" || r.type === "playlist" ? "🎬 " : r.type === "academic" ? "🎓 " : "📄 "}
              {r.title}
            </div>
            <div className="text-xs text-[var(--text-tertiary)] font-mono truncate mb-2 leading-none">{r.url}</div>
            {r.snippet && <div className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">{r.snippet}</div>}
            {!r.verified && (
              <span className="inline-flex mt-2 items-center gap-1 text-[10px] font-bold text-[var(--accent-amber)] uppercase tracking-wide bg-[var(--accent-amber-dim)] px-2 py-0.5 rounded">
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
      <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
        📝 Past Year Question Patterns
      </h4>
      <div className="text-[var(--text-secondary)] text-[14.5px] leading-relaxed">
        {renderMathAndText(expansion.pastYearPatterns)}
      </div>
    </div>
  );
}
