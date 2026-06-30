# AI Academic Copilot — Topic Reading View

## Goal

Replace the inline `TopicExpansionView` (currently rendered inside the accordion in
`app/copilot/page.tsx`) with a dedicated full-width reading screen optimized for
studying long-form content: concept overview, math, examples, exam patterns. This is
what opens when a student taps a topic node in `RoadmapMap` (see
`COPILOT_ROADMAP_UI_SPEC.md`). The data fetching (`/api/copilot/expand`) and types
(`TopicExpansion`, `WebResource` in `lib/copilot-types.ts`) are unchanged — this is a
presentation-layer rework only.

## Files touched

- `app/copilot/TopicReadingView.tsx` — **new file**.
- `app/copilot/page.tsx` — remove inline expansion render from `TopicNode` (that
  component is being replaced anyway per the map spec); add `activeReadingTopic` state
  and render `TopicReadingView` when set.
- Keep `renderMathAndText` (KaTeX helper, lines 20–54 of current `page.tsx`) — move it
  to `lib/copilot-math.ts` so both files can import it without duplication.
- `app/globals.css` — add `.copilot-reading-*` classes.

## Layout principles (this is the fix for "bad to read from large content")

- Max content width **560px**, centered. Long line lengths are the #1 readability
  killer — never let prose run full-bleed across a wide viewport.
- Body text: 14.5–15px, `line-height: 1.75`, color `var(--text-secondary)` not
  `var(--text-primary)` — primary is reserved for headings so paragraphs don't compete
  visually with section titles.
- One topic per screen. No accordion-in-accordion. No nested scroll containers — the
  page itself scrolls.
- The road/map is NOT rendered alongside this view. Replace it with a single slim
  progress bar (current topic index / total in this unit) plus a back affordance, so
  context is preserved without taking reading-width real estate.
- Tabs (Overview / Resources / Exam patterns) restyled as flat glass pills, same pattern
  already used in `TopicExpansionView` today — keep the three-tab structure, it works
  fine for organizing content, the prose layout is what was failing.

## Component

```tsx
// app/copilot/TopicReadingView.tsx
"use client";
import React, { useEffect, useState } from "react";
import type { RoadmapTopic, RoadmapUnit, TopicExpansion, WebResource } from "@/lib/copilot-types";
import { renderMathAndText } from "@/lib/copilot-math";

interface TopicReadingViewProps {
  topic: RoadmapTopic;
  unit: RoadmapUnit;
  topicIndexInUnit: number; // 1-based, for "Topic 3 of 6"
  expansion: TopicExpansion | { loading: true } | undefined;
  onFetchExpansion: () => void; // calls existing /api/copilot/expand via handleExpand
  onBack: () => void;
  onNext: () => void; // advances to next topic in unit, also marks current complete
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
}

export function TopicReadingView(props: TopicReadingViewProps) {
  const { topic, unit, topicIndexInUnit, expansion, onFetchExpansion, onBack, onNext, onPrev, hasNext, hasPrev } = props;
  const [activeTab, setActiveTab] = useState<"overview" | "resources" | "exam">("overview");

  useEffect(() => {
    if (!expansion) onFetchExpansion();
  }, [topic.id]); // re-fetch only when topic changes, reuses existing failure/retry logic in page.tsx

  const isLoading = !expansion || (expansion as any).loading;
  const hasFailed = (expansion as any)?._failed;

  return (
    <div className="copilot-reading-view">
      <div className="copilot-reading-progressbar">
        <button onClick={onBack} aria-label="Back to roadmap">&larr;</button>
        <div className="copilot-reading-track">
          <div
            className="copilot-reading-fill"
            style={{ width: `${(topicIndexInUnit / unit.topics.length) * 100}%` }}
          />
        </div>
        <span>Topic {topicIndexInUnit} of {unit.topics.length}</span>
      </div>

      <div className="copilot-reading-body">
        {isLoading && <ReadingSkeleton />}
        {hasFailed && (
          <div className="copilot-error">
            <p>{(expansion as TopicExpansion).conceptOverview}</p>
            <button onClick={onFetchExpansion}>Retry</button>
          </div>
        )}
        {!isLoading && !hasFailed && expansion && (
          <>
            <div className="copilot-reading-tabs">
              {(["overview", "resources", "exam"] as const).map((tab) => (
                <button
                  key={tab}
                  className={`copilot-reading-tab ${activeTab === tab ? "active" : ""}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === "overview" && "Overview"}
                  {tab === "resources" && `Resources \u00b7 ${(expansion as TopicExpansion).articles.length + (expansion as TopicExpansion).youtubeResources.length + (expansion as TopicExpansion).academicReferences.length}`}
                  {tab === "exam" && "Exam patterns"}
                </button>
              ))}
            </div>

            <h1 className="copilot-reading-title">{topic.name}</h1>
            <p className="copilot-reading-meta">
              {unit.title} &middot; {topic.difficulty} difficulty &middot; ~{topic.estimatedMinutes} min
            </p>

            {activeTab === "overview" && <OverviewTab expansion={expansion as TopicExpansion} />}
            {activeTab === "resources" && <ResourcesTab expansion={expansion as TopicExpansion} />}
            {activeTab === "exam" && <ExamTab expansion={expansion as TopicExpansion} />}
          </>
        )}

        <div className="copilot-reading-nav">
          <button onClick={onPrev} disabled={!hasPrev}>&larr; Previous topic</button>
          <button className="copilot-reading-cta" onClick={onNext}>
            {hasNext ? "Mark complete & continue" : "Mark complete & finish unit"}
          </button>
        </div>
      </div>
    </div>
  );
}
```

`OverviewTab` renders `expansion.conceptOverview` split by `\n` into `<p>` tags (reuse
exact logic from current `TopicExpansionView`), then `mathematicalExplanation` in a
monospace code-style block, then `examples` as left-bordered callout blocks (see mockup:
`border-left: 2px solid var(--accent-primary)`, no full border/card, keeps long example
lists from feeling like a stack of boxes).

`ResourcesTab` and `ExamTab` reuse `ResourceSection`/`pastYearPatterns` rendering from
the current file almost unchanged — only the outer container styling changes.

## `onNext` behavior (new — does not exist today)

Calls the existing `handleToggleTopicStatus(topic.id)` (already in `page.tsx`, already
persists via `saveRoadmap`/`/api/copilot/save`) to mark the current topic complete, then
advances `activeReadingTopic` to the next topic in `unit.topics` sorted by
`recommendedOrder`. If it's the last topic in the unit, call `onBack()` to return to the
map so the student sees the checkpoint flip to completed.

## CSS additions

```css
.copilot-reading-view { max-width: 560px; margin: 0 auto; }
.copilot-reading-progressbar {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 0; border-bottom: 1px solid var(--border-subtle);
}
.copilot-reading-track {
  flex: 1; height: 5px; background: var(--bg-tertiary);
  border-radius: 3px; overflow: hidden;
}
.copilot-reading-fill { height: 100%; background: var(--accent-primary); }
.copilot-reading-tabs { display: flex; gap: 6px; margin: 16px 0 14px; }
.copilot-reading-tab {
  font-size: 12px; font-weight: 500; padding: 7px 14px;
  border-radius: 8px; color: var(--text-secondary); background: transparent;
}
.copilot-reading-tab.active { background: var(--accent-purple-dim); color: var(--accent-primary); }
.copilot-reading-title { font-size: 20px; font-weight: 600; margin: 0 0 4px; }
.copilot-reading-meta { font-size: 12px; color: var(--text-secondary); margin-bottom: 20px; }
.copilot-reading-body p { font-size: 14.5px; line-height: 1.75; color: var(--text-secondary); margin-bottom: 16px; }
.copilot-reading-nav {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--border-subtle);
}
.copilot-reading-cta {
  background: var(--accent-primary); color: var(--color-canvas);
  font-size: 12.5px; font-weight: 600; padding: 9px 18px; border-radius: 9px;
}
```

`ReadingSkeleton` — simple pulsing gray bars matching the loading message already used
("Generating detailed explanation with resources... (may take 15-30s)"), shown in the
reading layout instead of the small inline `copilot-topic-loading` spinner.

## Out of scope for this file

- Caching `expansion` results to Supabase so re-opening a topic doesn't re-trigger
  `/api/copilot/expand` and its 3 web searches — that's a backend change, see
  `COPILOT_DATA_MODEL_CHANGES.md`.
