# AI Academic Copilot — Roadmap Map UI Redesign

## Goal

Replace the current flat accordion tree (`RoadmapTree` → `UnitNode` → `TopicNode` in
`app/copilot/page.tsx`) with a navigation-only "road map" component: a winding path
with a checkpoint node per unit, and a sub-trail of smaller nodes per topic when a
checkpoint is opened. This component is for **navigation and progress only** — it does
NOT render long-form content. Tapping a topic node opens the separate reading view
(see `COPILOT_READING_VIEW_SPEC.md`).

Do NOT touch `lib/copilot-engine.ts` pipeline logic (`runFullPipeline`, `parseSyllabus`,
`generateRoadmap`, `expandTopic`). This is a UI-layer change only. Do NOT change
`lib/copilot-types.ts` data shapes — `RoadmapTopic.status`, `.difficulty`,
`.prerequisites`, `.estimatedMinutes` already carry everything the map needs.

## Files touched

- `app/copilot/page.tsx` — replace `RoadmapTree`, `UnitNode` exports with new map
  components below. Keep `SyllabusHeader`, `StatCard`, `ScheduleView`,
  `DifficultyBadge` as-is (still used above/below the map).
- `app/copilot/RoadmapMap.tsx` — **new file**, contains all map components.
- `app/globals.css` — add `.copilot-map-*` classes (section below). Keep existing
  `.copilot-*` classes; don't delete, the reading view still uses some.

## Visual language (use existing design tokens — do not hardcode hex outside this list)

```
Background canvas:   var(--color-canvas)        (#09090b dark mode)
Road completed:      var(--accent-primary)       (#8251ee — same value memory calls "#7c6ff7", confirm with sir which is current)
Road future:         var(--border-subtle)        (#1c1c1e)
Checkpoint completed: var(--accent-primary) fill, var(--color-canvas) checkmark
Checkpoint current:   var(--accent-primary) ring + pulse, transparent fill
Checkpoint locked:    var(--bg-tertiary) fill, var(--text-secondary) padlock icon, opacity 0.5
Glass card:           background: var(--bg-elevated); backdrop-filter: blur(12px);
                      border: 1px solid var(--border-subtle);
```

Node states map directly from existing data, no new fields needed:
- `completed` → all topics in unit have `status === "completed"`
- `current` → first unit where not all topics are completed AND not locked
- `locked` → any topic's `prerequisites` reference a topic ID with `status !== "completed"`
  in an earlier unit (this logic does not exist today — `prerequisites` is currently
  stored but never read for gating. Add a pure helper, see below.)

## New helper — prerequisite gating

Add to `lib/copilot-types.ts` or a new `lib/copilot-progress.ts`:

```ts
import type { RoadmapUnit, RoadmapTopic } from "./copilot-types";

export type NodeState = "completed" | "current" | "locked";

export function getTopicState(
  topic: RoadmapTopic,
  allTopics: RoadmapTopic[]
): NodeState {
  if (topic.status === "completed") return "completed";
  const unmet = topic.prerequisites.some((prereqId) => {
    const prereq = allTopics.find((t) => t.id === prereqId);
    return prereq && prereq.status !== "completed";
  });
  return unmet ? "locked" : "current";
}

export function getUnitState(unit: RoadmapUnit, allTopics: RoadmapTopic[]): NodeState {
  const states = unit.topics.map((t) => getTopicState(t, allTopics));
  if (states.every((s) => s === "completed")) return "completed";
  if (states.some((s) => s === "locked") && states.every((s) => s !== "current")) return "locked";
  return "current";
}
```

`onToggleTopicStatus` in `app/copilot/page.tsx` already flips `status`, which is all
this gating needs — no backend change required for locking to work.

## Component: `RoadmapMap` (replaces `RoadmapTree`)

```tsx
// app/copilot/RoadmapMap.tsx
"use client";
import React, { useMemo, useState } from "react";
import type { StudyRoadmap, RoadmapUnit, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState, getTopicState, NodeState } from "@/lib/copilot-progress";

interface RoadmapMapProps {
  roadmap: StudyRoadmap;
  onOpenTopic: (topic: RoadmapTopic) => void; // opens reading view, not inline expand
}

export function RoadmapMap({ roadmap, onOpenTopic }: RoadmapMapProps) {
  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);
  const [openUnitId, setOpenUnitId] = useState<string | null>(null);

  // Alternate checkpoint x-position left/right per unit index for the winding effect.
  const checkpointX = (i: number) => (i % 2 === 0 ? 80 : 320);
  const checkpointY = (i: number) => 70 + i * 160;

  return (
    <div className="copilot-map-wrap">
      <svg
        width="100%"
        viewBox={`0 0 400 ${70 + roadmap.units.length * 160}`}
        className="copilot-map-svg"
        role="img"
        aria-label={`Study roadmap for ${roadmap.subject} with ${roadmap.units.length} units`}
      >
        <RoadPath units={roadmap.units} allTopics={allTopics} checkpointX={checkpointX} checkpointY={checkpointY} />
        {roadmap.units.map((unit, i) => (
          <Checkpoint
            key={unit.id}
            unit={unit}
            index={i}
            x={checkpointX(i)}
            y={checkpointY(i)}
            state={getUnitState(unit, allTopics)}
            isOpen={openUnitId === unit.id}
            onClick={() => setOpenUnitId(openUnitId === unit.id ? null : unit.id)}
          />
        ))}
      </svg>

      {roadmap.units.map(
        (unit) =>
          openUnitId === unit.id && (
            <TopicTrail
              key={unit.id}
              unit={unit}
              allTopics={allTopics}
              onOpenTopic={onOpenTopic}
            />
          )
      )}
    </div>
  );
}
```

`RoadPath` draws the connecting bezier curve between checkpoint coordinates
(reuse the curve formula from the concept mockup: `M x0 y0 C x0 y0+35, x1 y1-35, x1 y1`
chained between consecutive checkpoints). Color each segment by whether the unit it
leads INTO is completed (solid accent), current (gradient accent → border-subtle), or
locked (border-subtle, dashed).

`Checkpoint` is a clickable `<g>`: filled circle + checkmark/lock/pulse-ring per
`NodeState`, plus a `<text>` label for the unit title underneath (see SVG text rules —
unit titles longer than ~18 chars must wrap or truncate with `…`, full title goes in the
glass label, not the SVG).

`TopicTrail` renders a smaller vertical list (not SVG — plain HTML, easier for text-heavy
topic names) directly below the tapped checkpoint, styled as the glass connected-list
from the concept mockup (filled circle + check for completed, pulsing ring for current,
padlock for locked). Each row's `onClick` calls `onOpenTopic(topic)` — **never** renders
expanded content inline. That responsibility moves entirely to the reading view.

## Wiring into `app/copilot/page.tsx`

Replace:
```tsx
{state.roadmap && state.step === "done" && (
  <RoadmapTree roadmap={state.roadmap} ... />
)}
```
with:
```tsx
{state.roadmap && state.step === "done" && (
  <RoadmapMap roadmap={state.roadmap} onOpenTopic={handleOpenReadingView} />
)}
```
`handleOpenReadingView` is new state (`activeReadingTopic: RoadmapTopic | null`) that,
when set, renders the `TopicReadingView` component full-width in place of the map (or as
an overlay — decide in implementation, but keep the collapsed progress strip visible per
the reading-view spec so the student doesn't lose place). Triggering `onExpand` (the
existing `/api/copilot/expand` call) happens inside `TopicReadingView`, not here — see
`COPILOT_READING_VIEW_SPEC.md`.

## CSS additions (`app/globals.css`)

```css
.copilot-map-wrap { position: relative; max-width: 460px; margin: 0 auto; }
.copilot-map-svg { display: block; overflow: visible; }
.copilot-checkpoint-pulse {
  animation: copilot-pulse 2.2s ease-in-out infinite;
}
@keyframes copilot-pulse {
  0% { r: 24px; opacity: 0.5; }
  100% { r: 32px; opacity: 0; }
}
.copilot-trail-card {
  background: var(--bg-elevated);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 10px 14px;
}
.copilot-trail-card.current {
  border-color: var(--accent-primary);
  background: var(--accent-purple-dim);
}
.copilot-trail-card.locked { opacity: 0.5; }
```

## Out of scope for this file

- Mobile horizontal-scroll variant of the road (flag as a follow-up enhancement,
  not required for v1).
- Mile-marker rendering of `roadmap.suggestedSchedule` on the road (follow-up; the
  existing `ScheduleView` collapsible list stays below the map for now).
