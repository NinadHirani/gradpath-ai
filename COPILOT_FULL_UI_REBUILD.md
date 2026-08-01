# AI Academic Copilot — Full UI Rebuild Spec
## Road Map + Unit Trail + Reading View

---

## Overview

Three screens, one continuous flow:

```
[Road Map] → tap checkpoint → [Unit Trail] → tap topic → [Reading View]
                                                              ↓
                                          "Mark complete & continue" → next topic
                                          "← Road" button → back to Road Map
```

All three screens already have their state and data wiring correct in
`app/copilot/page.tsx` — this spec is **purely visual/layout changes** to
`app/copilot/RoadmapMap.tsx` and `app/copilot/TopicReadingView.tsx`.
Do NOT touch `app/copilot/page.tsx`, `lib/copilot-engine.ts`,
`lib/copilot-types.ts`, or `lib/copilot-progress.ts`.

---

## Screen 1 — Road Map (`app/copilot/RoadmapMap.tsx`)

### What's wrong with current implementation

- `Checkpoint` renders the unit title as a truncated SVG `<text>` label
  underneath the node — on long unit names it clips badly and overlaps
  adjacent labels
- `RoadPath` draws a thin `strokeWidth="6"` bezier — too thin, no gradient,
  no dashed centre line, looks like a basic line not a road
- `TopicTrail` renders as a separate `<div>` below the entire SVG — not
  anchored to the tapped checkpoint, appears detached
- No glass card beside each checkpoint showing unit name + status
- `checkpointY` spacing (`70 + i * 160`) is too tight — cards beside
  checkpoints need `200px` vertical gap minimum

### Replace `RoadmapMap` function entirely

```tsx
export function RoadmapMap({ roadmap, onOpenTopic }: RoadmapMapProps) {
  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);
  const [openUnitId, setOpenUnitId] = useState<string | null>(null);

  const checkpointX = (i: number) => (i % 2 === 0 ? 80 : 320);
  const checkpointY = (i: number) => 60 + i * 200;
  const svgHeight = 60 + roadmap.units.length * 200;

  const completedCount = allTopics.filter((t) => t.status === "completed").length;
  const pct = allTopics.length > 0 ? Math.round((completedCount / allTopics.length) * 100) : 0;

  return (
    <div className="copilot-map-root">
      {/* Top bar */}
      <div className="copilot-map-topbar">
        <div className="copilot-map-subject">
          <div className="copilot-map-subject-title">{roadmap.subject}</div>
          <div className="copilot-map-subject-sub">
            {roadmap.units.length} units &middot; {roadmap.totalHours}h total
          </div>
        </div>
        <div className="copilot-map-pct">{pct}%</div>
      </div>

      {/* Road SVG + Glass cards together */}
      <div className="copilot-map-stage" style={{ height: svgHeight }}>
        <svg
          width="100%"
          viewBox={`0 0 400 ${svgHeight}`}
          className="copilot-map-svg"
          role="img"
          aria-label={`Study roadmap for ${roadmap.subject}`}
        >
          <defs>
            <linearGradient id="copilot-road-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8251ee" stopOpacity="1" />
              <stop offset="30%" stopColor="#8251ee" stopOpacity="0.65" />
              <stop offset="70%" stopColor="#8251ee" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#2a2a30" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          <RoadPath units={roadmap.units} allTopics={allTopics}
            checkpointX={checkpointX} checkpointY={checkpointY} />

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

        {/* Glass label cards — positioned absolutely beside each checkpoint */}
        {roadmap.units.map((unit, i) => {
          const cx = checkpointX(i);
          const cy = checkpointY(i);
          const unitState = getUnitState(unit, allTopics);
          const completedTopics = unit.topics.filter((t) => t.status === "completed").length;

          // Cards on the opposite side from the checkpoint
          const cardOnRight = cx < 200;
          const cardLeft = cardOnRight ? "calc(50% + 40px)" : undefined;
          const cardRight = cardOnRight ? undefined : "calc(50% + 40px)";
          // Vertical: centred on cy, as percentage of svgHeight
          const topPct = (cy / svgHeight) * 100;

          return (
            <div
              key={unit.id}
              className={`copilot-map-card ${unitState === "current" ? "active" : ""} ${unitState === "locked" ? "locked" : ""}`}
              style={{
                position: "absolute",
                top: `calc(${topPct}% - 26px)`,
                left: cardLeft,
                right: cardRight,
                width: 170,
              }}
              onClick={() => unitState !== "locked" &&
                setOpenUnitId(openUnitId === unit.id ? null : unit.id)}
            >
              <div className="copilot-map-card-num">Unit {unit.unitNumber}</div>
              <div className="copilot-map-card-name">{unit.title}</div>
              <div className="copilot-map-card-meta">
                {unitState === "completed" && `Completed · ${unit.topics.length}/${unit.topics.length}`}
                {unitState === "current" && `In progress · ${completedTopics}/${unit.topics.length} done`}
                {unitState === "locked" && "Locked"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Topic trail — slides in below the map when a unit is tapped */}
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

### Replace `RoadPath` function

```tsx
function RoadPath({ units, allTopics, checkpointX, checkpointY }: RoadPathProps) {
  if (units.length <= 1) return null;

  // Build one continuous path string through all checkpoints
  const points = units.map((_, i) => ({ x: checkpointX(i), y: checkpointY(i) }));
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    d += ` C ${p0.x} ${p0.y + 60}, ${p1.x} ${p1.y - 60}, ${p1.x} ${p1.y}`;
  }

  return (
    <>
      {/* Fat road fill — gradient from accent to dark */}
      <path d={d} fill="none" stroke="url(#copilot-road-grad)"
        strokeWidth="14" strokeLinecap="round" />
      {/* Dashed centre line overlay */}
      <path d={d} fill="none" stroke="rgba(255,255,255,0.07)"
        strokeWidth="2" strokeDasharray="4 14" strokeLinecap="round" />
    </>
  );
}
```

### Replace `Checkpoint` function

Checkpoints are SVG-only (no text labels — text is in the glass cards above).

```tsx
function Checkpoint({ unit, index, x, y, state, isOpen, onClick }: CheckpointProps) {
  if (state === "completed") {
    return (
      <g onClick={onClick} style={{ cursor: "pointer" }}>
        <circle cx={x} cy={y} r="20" fill="#8251ee" />
        <path d={`M ${x-7} ${y} L ${x-2} ${y+5} L ${x+8} ${y-6}`}
          fill="none" stroke="#0f0f11" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (state === "current") {
    return (
      <g onClick={onClick} style={{ cursor: "pointer" }}>
        {/* Pulse ring — animate r and opacity */}
        <circle cx={x} cy={y} r="20" fill="none" stroke="#8251ee" strokeWidth="2" opacity="0.35">
          <animate attributeName="r" values="20;30;20" dur="2.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0;0.4" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx={x} cy={y} r="20" fill="#0f0f11" stroke="#8251ee" strokeWidth="2.5" />
        <text x={x} y={y + 4} textAnchor="middle"
          fill="#a99bff" fontSize="11" fontWeight="600"
          fontFamily="-apple-system, Inter, sans-serif">
          {unit.unitNumber}
        </text>
      </g>
    );
  }

  // locked
  return (
    <g opacity="0.45">
      <circle cx={x} cy={y} r="18" fill="#1a1a22" stroke="#2a2a38" strokeWidth="1.5" />
      <path d={`M ${x-5} ${y+1} h10 v7 h-10 z`}
        fill="none" stroke="#3a3a48" strokeWidth="1.5" strokeLinejoin="round" />
      <path d={`M ${x-3} ${y+1} v-3 a3 3 0 0 1 6 0 v3`}
        fill="none" stroke="#3a3a48" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}
```

### Replace `TopicTrail` function

```tsx
function TopicTrail({ unit, allTopics, onOpenTopic }: TopicTrailProps) {
  const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
  const completedCount = sorted.filter((t) => t.status === "completed").length;
  const progressPct = sorted.length > 0 ? (completedCount / sorted.length) * 100 : 0;

  return (
    <div className="copilot-trail-root">
      {/* Trail header */}
      <div className="copilot-trail-header">
        <div className="copilot-trail-back">&#8592; Road</div>
        <div className="copilot-trail-unit-info">
          <div className="copilot-trail-unit-title">
            Unit {unit.unitNumber} — {unit.title}
          </div>
          <div className="copilot-trail-unit-meta">
            {completedCount} of {sorted.length} topics
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="copilot-trail-progbar">
        <div className="copilot-trail-progfill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Connected topic list */}
      <div className="copilot-trail-list">
        <div className="copilot-trail-spine" />
        {sorted.map((topic, idx) => {
          const state = getTopicState(topic, allTopics);
          return (
            <div key={topic.id} className={`copilot-trail-item state-${state}`}>
              <div className={`copilot-trail-dot dot-${state}`}>
                {state === "completed" && <span style={{ color: "#0f0f11", fontSize: 13, fontWeight: 700 }}>✓</span>}
                {state === "current" && <span style={{ color: "#a99bff", fontSize: 11, fontWeight: 700 }}>{idx + 1}</span>}
                {state === "locked" && <span style={{ fontSize: 12 }}>🔒</span>}
              </div>
              <div
                className={`copilot-trail-card card-${state}`}
                onClick={() => state !== "locked" && onOpenTopic(topic)}
              >
                <div className="copilot-trail-card-name">{topic.name}</div>
                <div className="copilot-trail-card-meta">
                  <span className={`copilot-diff-badge copilot-diff-${topic.difficulty}`}>
                    {topic.difficulty.toUpperCase()}
                  </span>
                  <span className="copilot-trail-card-time">{topic.estimatedMinutes}m</span>
                  {state === "locked" && <span className="copilot-trail-card-lock">Complete previous topic first</span>}
                  {state === "current" && <span className="copilot-trail-card-action">Tap to study →</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <div className="copilot-trail-footer">
        {sorted.find((t) => getTopicState(t, allTopics) === "current") && (
          <button
            className="copilot-trail-cta"
            onClick={() => {
              const next = sorted.find((t) => getTopicState(t, allTopics) === "current");
              if (next) onOpenTopic(next);
            }}
          >
            Continue studying &#8594;
          </button>
        )}
      </div>
    </div>
  );
}
```

### CSS for Road Map + Trail (add to `app/globals.css`)

```css
/* ── Road Map ── */
.copilot-map-root {
  max-width: 520px;
  margin: 0 auto;
  padding: 0 16px 40px;
}
.copilot-map-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border-subtle);
}
.copilot-map-subject-title { color: var(--text-primary); font-size: 15px; font-weight: 600; }
.copilot-map-subject-sub   { color: var(--text-secondary); font-size: 11px; margin-top: 2px; }
.copilot-map-pct {
  width: 38px; height: 38px; border-radius: 50%;
  background: var(--accent-purple-dim);
  border: 1px solid rgba(130,81,238,0.3);
  display: flex; align-items: center; justify-content: center;
  color: var(--accent-primary); font-size: 11px; font-weight: 700;
}
.copilot-map-stage { position: relative; width: 100%; }
.copilot-map-svg   { display: block; width: 100%; overflow: visible; }

/* Glass label cards */
.copilot-map-card {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  padding: 8px 12px;
  cursor: pointer;
  transition: border-color 0.15s;
}
.copilot-map-card.active {
  background: var(--accent-purple-dim);
  border-color: rgba(130,81,238,0.4);
}
.copilot-map-card.locked { opacity: 0.4; cursor: default; }
.copilot-map-card-num  { color: var(--text-secondary); font-size: 10px; margin-bottom: 2px; }
.copilot-map-card-name { color: var(--text-primary); font-size: 12px; font-weight: 500; }
.copilot-map-card.active .copilot-map-card-name { color: #fff; }
.copilot-map-card-meta { color: var(--text-secondary); font-size: 10px; margin-top: 3px; }
.copilot-map-card.active .copilot-map-card-meta { color: var(--accent-primary); }

/* ── Topic Trail ── */
.copilot-trail-root {
  margin-top: 24px;
  padding: 20px 18px 24px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  backdrop-filter: blur(12px);
}
.copilot-trail-header {
  display: flex; align-items: flex-start; gap: 10px; margin-bottom: 14px;
}
.copilot-trail-back {
  color: var(--accent-primary); font-size: 12px; cursor: pointer;
  padding: 4px 10px; border-radius: 6px;
  background: var(--accent-purple-dim);
  border: 1px solid rgba(130,81,238,0.2);
  white-space: nowrap;
  display: none; /* shown only when trail is fullscreen on mobile - keep for future */
}
.copilot-trail-unit-title { color: var(--text-primary); font-size: 15px; font-weight: 600; }
.copilot-trail-unit-meta  { color: var(--text-secondary); font-size: 11px; margin-top: 2px; }
.copilot-trail-progbar {
  height: 3px; background: var(--bg-tertiary); border-radius: 2px;
  margin-bottom: 20px; overflow: hidden;
}
.copilot-trail-progfill { height: 100%; background: var(--accent-primary); border-radius: 2px; transition: width 0.3s; }

/* Connected list */
.copilot-trail-list { position: relative; padding-left: 36px; display: flex; flex-direction: column; gap: 0; }
.copilot-trail-spine {
  position: absolute; left: 15px; top: 16px; bottom: 16px;
  width: 2px;
  background: linear-gradient(180deg, var(--accent-primary) 0%, var(--accent-primary) 55%, var(--border-subtle) 100%);
}
.copilot-trail-item { display: flex; align-items: flex-start; gap: 14px; padding: 10px 0; position: relative; }
.copilot-trail-dot {
  position: absolute; left: -36px;
  width: 32px; height: 32px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.dot-completed { background: var(--accent-primary); }
.dot-current   {
  background: var(--color-canvas);
  border: 2.5px solid var(--accent-primary);
  box-shadow: 0 0 0 5px var(--accent-purple-dim);
}
.dot-locked    { background: var(--bg-tertiary); border: 1.5px solid var(--border-subtle); opacity: 0.5; }

/* Trail cards */
.copilot-trail-card {
  flex: 1; border-radius: 12px; padding: 10px 13px;
  transition: border-color 0.15s, transform 0.1s;
}
.card-completed {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.07);
}
.card-current {
  background: var(--accent-purple-dim);
  border: 1px solid rgba(130,81,238,0.35);
  cursor: pointer;
}
.card-current:hover { transform: translateX(3px); }
.card-locked  {
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.05);
  opacity: 0.5;
}
.copilot-trail-card-name {
  font-size: 13px; font-weight: 500; margin-bottom: 4px;
}
.card-completed .copilot-trail-card-name { color: var(--text-secondary); text-decoration: line-through; }
.card-current  .copilot-trail-card-name { color: var(--text-primary); }
.card-locked   .copilot-trail-card-name { color: var(--text-secondary); }
.copilot-trail-card-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.copilot-trail-card-time   { color: var(--text-secondary); font-size: 11px; font-family: ui-monospace, monospace; }
.copilot-trail-card-lock   { color: var(--text-secondary); font-size: 10px; font-style: italic; }
.copilot-trail-card-action { color: var(--accent-primary); font-size: 11px; font-weight: 600; }

.copilot-trail-footer { margin-top: 18px; display: flex; justify-content: flex-end; }
.copilot-trail-cta {
  background: var(--accent-primary); color: var(--color-canvas);
  font-size: 12.5px; font-weight: 700; padding: 9px 20px;
  border-radius: 9px; cursor: pointer; border: none;
}
.copilot-trail-cta:hover { opacity: 0.88; }
```

---

## Screen 3 — Reading View (`app/copilot/TopicReadingView.tsx`)

The component structure and all props/handlers are correct — only the
visual layout needs to change. Replace the **outer wrapper div and the
top progress bar** to match the full-width reading-mode design.

### Replace outer wrapper + progress bar section

Find and replace this block (from `<div className="copilot-reading-view...">` down to the
closing of the progressbar `</div>`):

```diff
- <div className="copilot-reading-view w-full max-w-[560px] mx-auto px-4 py-6">
-   {/* Progress & Back Bar */}
-   <div className="copilot-reading-progressbar flex items-center gap-4 py-3 border-b border-[var(--border-subtle)] mb-6">
-     <button onClick={onBack} aria-label="Back to roadmap"
-       className="p-1.5 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors text-[var(--text-primary)] font-bold text-lg leading-none">
-       &larr;
-     </button>
-     <div className="copilot-reading-track flex-1 h-1.5 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
-       <div className="copilot-reading-fill h-full bg-[var(--accent-primary)] transition-all duration-300"
-         style={{ width: `${(topicIndexInUnit / unit.topics.length) * 100}%` }} />
-     </div>
-     <span className="text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap">
-       Topic {topicIndexInUnit} of {unit.topics.length}
-     </span>
-   </div>
```

```diff
+ <div className="copilot-rv-root">
+   {/* Top strip: back pill + breadcrumb + progress */}
+   <div className="copilot-rv-strip">
+     <button onClick={onBack} className="copilot-rv-back">&#8592; Road</button>
+     <div className="copilot-rv-breadcrumb">
+       <span>{unit.title}</span>
+       <span className="copilot-rv-sep">/</span>
+       <span className="copilot-rv-crumb-current">{topic.name}</span>
+     </div>
+     <div className="copilot-rv-unitprog">
+       <div className="copilot-rv-progtrack">
+         <div className="copilot-rv-progfill"
+           style={{ width: `${(topicIndexInUnit / unit.topics.length) * 100}%` }} />
+       </div>
+       <span className="copilot-rv-proglabel">
+         Topic {topicIndexInUnit} of {unit.topics.length}
+       </span>
+     </div>
+   </div>
```

### Replace the title+meta block

Find:
```tsx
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
```

Replace with:
```tsx
<div className="copilot-rv-header">
  <h1 className="copilot-rv-title">{topic.name}</h1>
  <div className="copilot-rv-meta">
    <span className="copilot-rv-meta-chip">{unit.title}</span>
    <span className="copilot-rv-meta-sep">&middot;</span>
    <DifficultyBadge level={topic.difficulty} />
    <span className="copilot-rv-meta-sep">&middot;</span>
    <span className="copilot-rv-meta-chip">&#x23F1; ~{topic.estimatedMinutes} min</span>
  </div>
</div>
```

### Replace the tabs block

Find the `copilot-reading-tabs` div and replace with:
```tsx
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
```

### Replace nav footer

Find the `copilot-reading-nav` div and replace with:
```tsx
<div className="copilot-rv-nav">
  <button onClick={onPrev} disabled={!hasPrev} className="copilot-rv-prev">
    &#8592; Previous topic
  </button>
  <button className="copilot-rv-next" onClick={onNext}>
    {hasNext ? "Mark complete & continue" : "Mark complete & finish unit"} &#8594;
  </button>
</div>
```

### Close tag: change `</div>` closing `copilot-reading-view` to close `copilot-rv-root`

The final closing `</div>` in the component return — change the comment
beside it to `{/* /copilot-rv-root */}` so it's traceable.

### CSS for Reading View (add to `app/globals.css`)

```css
/* ── Reading View ── */
.copilot-rv-root {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
}

/* Top strip */
.copilot-rv-strip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 20px;
  background: rgba(255,255,255,0.02);
  border-bottom: 1px solid var(--border-subtle);
  border-radius: 16px 16px 0 0;
}
.copilot-rv-back {
  display: flex; align-items: center; gap: 5px;
  color: var(--accent-primary); font-size: 12px; font-weight: 600;
  padding: 4px 10px; border-radius: 6px;
  background: var(--accent-purple-dim);
  border: 1px solid rgba(130,81,238,0.2);
  cursor: pointer; white-space: nowrap;
}
.copilot-rv-breadcrumb {
  flex: 1; display: flex; align-items: center; gap: 6px;
  color: var(--text-secondary); font-size: 11px; overflow: hidden;
}
.copilot-rv-breadcrumb span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.copilot-rv-sep { opacity: 0.4; }
.copilot-rv-crumb-current { color: var(--text-primary); font-weight: 500; }
.copilot-rv-unitprog { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.copilot-rv-progtrack {
  width: 80px; height: 4px; background: var(--bg-tertiary);
  border-radius: 2px; overflow: hidden;
}
.copilot-rv-progfill { height: 100%; background: var(--accent-primary); transition: width 0.3s; }
.copilot-rv-proglabel { color: var(--text-secondary); font-size: 11px; white-space: nowrap; }

/* Content body */
.copilot-rv-root .copilot-reading-body {
  padding: 24px 28px 0;
}

/* Header */
.copilot-rv-header  { margin-bottom: 18px; }
.copilot-rv-title   { color: var(--text-primary); font-size: 22px; font-weight: 600; margin-bottom: 6px; line-height: 1.3; }
.copilot-rv-meta    { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.copilot-rv-meta-chip { color: var(--text-secondary); font-size: 12px; }
.copilot-rv-meta-sep  { color: var(--border-subtle); }

/* Tabs */
.copilot-rv-tabs { display: flex; gap: 4px; margin-bottom: 20px; }
.copilot-rv-tab  {
  font-size: 12px; font-weight: 500; padding: 7px 14px;
  border-radius: 7px; cursor: pointer; color: var(--text-secondary);
  background: transparent; border: none;
  transition: background 0.12s, color 0.12s;
}
.copilot-rv-tab:hover  { background: var(--bg-tertiary); }
.copilot-rv-tab.active { background: var(--accent-purple-dim); color: var(--accent-primary); }

/* Nav footer */
.copilot-rv-nav {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 28px 20px;
  border-top: 1px solid var(--border-subtle);
  margin-top: 24px;
  background: rgba(255,255,255,0.01);
  border-radius: 0 0 16px 16px;
}
.copilot-rv-prev {
  color: var(--text-secondary); font-size: 12.5px; font-weight: 500;
  cursor: pointer; background: transparent; border: none;
  display: flex; align-items: center; gap: 5px;
}
.copilot-rv-prev:disabled { opacity: 0.35; cursor: not-allowed; }
.copilot-rv-next {
  background: var(--accent-primary); color: var(--color-canvas);
  font-size: 12.5px; font-weight: 700; padding: 9px 20px;
  border-radius: 9px; cursor: pointer; border: none;
  display: flex; align-items: center; gap: 6px;
}
.copilot-rv-next:hover { opacity: 0.88; }
```

---

## What NOT to change

- `lib/copilot-progress.ts` — `getUnitState`, `getTopicState` are correct, used as-is
- `app/copilot/copilot-shared-ui.tsx` — `DifficultyBadge` stays there
- `app/copilot/page.tsx` — all state (`openUnitId`, `activeReadingTopicId`),
  handlers (`handleExpand`, `handleToggleTopicStatus`, `handleNext`, `handlePrev`),
  and the `RoadmapMap` / `TopicReadingView` mounting logic are correct
- `lib/copilot-engine.ts` — pipeline untouched
- `OverviewTab`, `ResourcesTab`, `ExamTab`, `ReadingSkeleton` inside
  `TopicReadingView.tsx` — content rendering is correct, only outer layout changed
- `TopicStateIndicator` inside `RoadmapMap.tsx` — no longer used after
  the trail rewrite above, safe to delete
