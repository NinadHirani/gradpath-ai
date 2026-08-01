# AI Academic Copilot — Split-Panel Layout with Resizable Sidebar

## Goal

Rebuild the copilot page from a single-column switching layout into a persistent
two-panel split:

- **Left panel** (resizable, collapsible): snake road → unit trail on tap
- **Right panel** (flex-1): search/home OR reading view
- A **drag handle** between them lets students resize to any width (200–420px)
- A **collapse button** on the handle and a **⤢ fullscreen button** in the reading
  strip both collapse the left panel to 0, giving full-width reading mode
- The left panel re-expands via an **expand pill** that appears on the left edge
  of the right panel when collapsed

The roadmap and reading view no longer toggle-replace each other. Instead the left
panel always shows the road/trail, and the right panel always shows the
home/reading view — both visible simultaneously.

---

## Files touched

- `app/copilot/page.tsx` — restructure the `return` block entirely (layout only)
- `app/copilot/RoadmapMap.tsx` — minor: `TopicTrail` no longer needs its own `onBack`
  handler since "← Road" is now just switching the left panel view back to the road
- `app/globals.css` — add `.copilot-split-*` classes
- Do NOT change `lib/copilot-engine.ts`, `lib/copilot-types.ts`,
  `lib/copilot-progress.ts`, any API routes, or any data/state logic

---

## 1. New state in `app/copilot/page.tsx`

Add these three state variables immediately after the existing
`activeReadingTopicId` state (around line 32):

```ts
// Split-panel layout state
const [leftPanelWidth, setLeftPanelWidth] = useState(290);     // px
const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
const [openUnitId, setOpenUnitId] = useState<string | null>(null); // which unit's trail is shown
```

Add this ref for drag tracking, alongside the state declarations:

```ts
const dragState = useRef<{ dragging: boolean; startX: number; startWidth: number }>({
  dragging: false, startX: 0, startWidth: 290,
});
```

---

## 2. New drag handlers in `app/copilot/page.tsx`

Add these three handlers immediately after the existing `handleGenerateProject`
callback, before the `isLoading` derived value:

```ts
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
```

---

## 3. Replace the entire `return` block in `app/copilot/page.tsx`

Remove the existing `return (...)` completely and replace with:

```tsx
return (
  <div className="copilot-split-shell">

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
        const { getTopicState } = require("@/lib/copilot-progress");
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
      {activeReadingTopic && (
        <div className="copilot-rv-strip">
          <button className="copilot-rv-back" onClick={() => setActiveReadingTopicId(null)}>
            &#8592; Road
          </button>
          <div className="copilot-rv-breadcrumb">
            <span>
              {state.roadmap?.units.find((u) => u.id === activeReadingTopic.unitId)?.title}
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
          {/* Hero */}
          <div className="hero-section copilot-hero-pb">
            <h1 className="hero-title copilot-hero-title">AI Academic Copilot</h1>
            <p className="hero-subtitle copilot-hero-subtitle">
              Enter a subject query like{" "}
              <strong>&quot;TOC, Semester 6, your university&quot;</strong> — the
              system will find the official syllabus, build a study roadmap, and let
              you deep-dive into each topic with real resources.
            </p>
          </div>
          {/* Search bar — unchanged from original */}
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
              {isLoading ? <span className="copilot-spinner" /> : "🔍 Search & Build Roadmap"}
            </button>
          </div>
          {/* Loading / Error / Syllabus header — unchanged from original */}
          {isLoading && (
            <div className="copilot-loading">
              <div className="copilot-loading-bar" />
              <p className="copilot-loading-text">
                {state.step === "searching" && "🔎 Analyzing your query and generating syllabus..."}
                {state.step === "parsing"   && "📄 Structuring syllabus into units and topics..."}
                {state.step === "roadmap"   && "🗺️ Building personalized study roadmap..."}
              </p>
              <p className="copilot-loading-hint">This may take 15–30 seconds</p>
            </div>
          )}
          {state.step === "error" && (
            <div className="copilot-error">
              <span>❌</span>
              <div>
                <strong>Something went wrong</strong>
                <p>{state.error}</p>
              </div>
            </div>
          )}
          {state.syllabus && state.step === "done" && (
            <SyllabusHeader syllabus={state.syllabus} roadmap={state.roadmap!} />
          )}
        </div>
      )}

      {/* Reading view (topic open) */}
      {state.roadmap && state.step === "done" && activeReadingTopic && (
        <TopicReadingView
          topic={activeReadingTopic}
          unit={state.roadmap.units.find((u) => u.id === activeReadingTopic.unitId)!}
          topicIndexInUnit={
            [...state.roadmap.units
              .find((u) => u.id === activeReadingTopic.unitId)!.topics]
              .sort((a, b) => a.recommendedOrder - b.recommendedOrder)
              .findIndex((t) => t.id === activeReadingTopic.id) + 1
          }
          expansion={state.expandedTopics[activeReadingTopic.id]}
          onFetchExpansion={() => handleExpand(activeReadingTopic)}
          onBack={() => setActiveReadingTopicId(null)}
          onNext={() => {
            if (activeReadingTopic.status !== "completed") {
              handleToggleTopicStatus(activeReadingTopic.id);
            }
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sorted.findIndex((t) => t.id === activeReadingTopic.id);
            if (idx < sorted.length - 1) setActiveReadingTopicId(sorted[idx + 1].id);
            else setActiveReadingTopicId(null);
          }}
          onPrev={() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            const idx = sorted.findIndex((t) => t.id === activeReadingTopic.id);
            if (idx > 0) setActiveReadingTopicId(sorted[idx - 1].id);
          }}
          hasNext={(() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            return sorted.findIndex((t) => t.id === activeReadingTopic.id) < sorted.length - 1;
          })()}
          hasPrev={(() => {
            const unit = state.roadmap!.units.find((u) => u.id === activeReadingTopic.unitId)!;
            const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
            return sorted.findIndex((t) => t.id === activeReadingTopic.id) > 0;
          })()}
          onUpdateDifficulty={(diff) => handleUpdateTopicDifficulty(activeReadingTopic.id, diff)}
          onUpdateTime={(min) => handleUpdateTopicTime(activeReadingTopic.id, min)}
          onUpdateNotes={(notes) => handleUpdateTopicNotes(activeReadingTopic.id, notes)}
          onGenerateProject={handleGenerateProject}
        />
      )}

      {/* Project Modal — unchanged from original */}
      {(isGeneratingProject || activeProject) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl animate-in rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 shadow-2xl zoom-in duration-300">
            <button
              onClick={() => { setActiveProject(null); setIsGeneratingProject(false); }}
              className="absolute right-4 top-4 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
            {/* Project content unchanged */}
          </div>
        </div>
      )}
    </div>
  </div>
);
```

---

## 4. `RoadmapMap` props update (`app/copilot/RoadmapMap.tsx`)

The component now receives `mode` and either `onUnitClick` (road mode) or
`activeUnitId` + `onBack` (trail mode). Update the props interface and
conditionally render road vs trail:

```ts
interface RoadmapMapProps {
  roadmap: StudyRoadmap;
  onOpenTopic: (topic: RoadmapTopic) => void;
  mode: "road" | "trail";
  // road mode only
  onUnitClick?: (unitId: string) => void;
  // trail mode only
  activeUnitId?: string;
  onBack?: () => void;
}
```

In the function body:

```tsx
export function RoadmapMap({ roadmap, onOpenTopic, mode, onUnitClick, activeUnitId, onBack }: RoadmapMapProps) {
  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);

  if (mode === "trail" && activeUnitId) {
    const unit = roadmap.units.find((u) => u.id === activeUnitId)!;
    return <TopicTrail unit={unit} allTopics={allTopics} onOpenTopic={onOpenTopic} />;
  }

  // Road mode — snake path, glass cards, checkpoint nodes
  // (existing RoadmapMap road rendering — keep as-is from COPILOT_FULL_UI_REBUILD.md)
  // Only change: onClick on glass cards and Checkpoint nodes calls onUnitClick(unit.id)
  // instead of setOpenUnitId internally (state is now in page.tsx)
  ...
}
```

Remove `useState<string | null>(null)` for `openUnitId` from `RoadmapMap` — it
moved to `page.tsx`. Remove `TopicTrail` inline render from inside `RoadmapMap`.

---

## 5. CSS (`app/globals.css`)

Add at the end of the file:

```css
/* ── Copilot Split Shell ── */
.copilot-split-shell {
  display: flex;
  height: calc(100vh - 56px); /* subtract topbar height */
  overflow: hidden;
  background: var(--color-canvas);
}

/* Left panel */
.copilot-split-left {
  flex-shrink: 0;
  background: var(--bg-elevated);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: width 0.25s cubic-bezier(.4,0,.2,1);
  min-width: 0;
}
.copilot-split-left.collapsed { width: 0 !important; border-right: none; }

/* Left top bar */
.copilot-split-left-top {
  padding: 12px 14px 10px;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}
.copilot-split-back-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.copilot-split-back-btn {
  color: var(--accent-primary); font-size: 11px; font-weight: 600;
  padding: 3px 9px; border-radius: 6px;
  background: var(--accent-purple-dim);
  border: 1px solid rgba(130,81,238,0.2);
  cursor: pointer; white-space: nowrap; flex-shrink: 0;
}
.copilot-split-unit-title { color: var(--text-primary); font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.copilot-split-unit-meta  { color: var(--text-secondary); font-size: 10px; margin-top: 1px; }
.copilot-split-subject-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.copilot-split-subject-name { color: var(--text-primary); font-size: 13px; font-weight: 600; }
.copilot-split-pct {
  background: var(--accent-purple-dim); color: var(--accent-primary);
  font-size: 10px; font-weight: 700; padding: 3px 8px;
  border-radius: 20px; border: 1px solid rgba(130,81,238,0.25);
}
.copilot-split-prog-row   { display: flex; align-items: center; gap: 8px; }
.copilot-split-prog-track { flex: 1; height: 3px; background: var(--bg-tertiary); border-radius: 2px; overflow: hidden; }
.copilot-split-prog-fill  { height: 100%; background: var(--accent-primary); transition: width 0.3s; }
.copilot-split-prog-label { color: var(--text-secondary); font-size: 10px; white-space: nowrap; }

/* Left scroll area */
.copilot-split-scroll {
  flex: 1; overflow-y: auto; overflow-x: hidden;
}
.copilot-split-scroll::-webkit-scrollbar { width: 0; }

/* Empty state */
.copilot-split-empty {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; height: 100%; gap: 10px; padding: 24px;
  text-align: center;
}
.copilot-split-empty-icon { font-size: 28px; opacity: 0.25; }
.copilot-split-empty-text { color: var(--text-secondary); font-size: 12px; line-height: 1.5; opacity: 0.6; }

/* Trail CTA */
.copilot-split-cta-row { padding: 10px 14px; border-top: 1px solid var(--border-subtle); flex-shrink: 0; }
.copilot-split-cta {
  width: 100%; background: var(--accent-primary); color: var(--color-canvas);
  font-size: 12px; font-weight: 700; padding: 9px;
  border-radius: 9px; border: none; cursor: pointer;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.copilot-split-cta:hover { opacity: 0.88; }

/* Left bottom tabs */
.copilot-split-tabs { display: flex; border-top: 1px solid var(--border-subtle); flex-shrink: 0; }
.copilot-split-tab {
  flex: 1; display: flex; flex-direction: column; align-items: center;
  gap: 3px; padding: 9px 0; cursor: pointer;
  color: var(--text-secondary); font-size: 9px; font-weight: 500;
  border-top: 2px solid transparent; white-space: nowrap;
}
.copilot-split-tab.active { color: var(--accent-primary); border-top-color: var(--accent-primary); }

/* Resize handle */
.copilot-split-handle {
  width: 4px; background: transparent; cursor: col-resize;
  position: relative; flex-shrink: 0; z-index: 10;
  transition: background 0.15s;
}
.copilot-split-handle:hover { background: rgba(130,81,238,0.45); }
.copilot-split-handle-grip {
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  display: flex; flex-direction: column; gap: 3px; pointer-events: none;
}
.copilot-split-handle-grip span {
  display: block; width: 2px; height: 14px;
  background: rgba(130,81,238,0.3); border-radius: 1px;
}
.copilot-split-collapse-btn {
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, calc(-50% - 28px));
  width: 20px; height: 36px;
  background: var(--bg-elevated); border: 1px solid rgba(130,81,238,0.3);
  border-radius: 10px; display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--accent-primary); font-size: 11px; z-index: 20;
}
.copilot-split-collapse-btn:hover { background: var(--accent-purple-dim); }

/* Right panel */
.copilot-split-right {
  flex: 1; display: flex; flex-direction: column;
  background: var(--color-canvas); min-width: 0; position: relative;
  overflow: hidden;
}

/* Expand pill */
.copilot-split-expand-btn {
  position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
  width: 28px; height: 48px;
  background: var(--bg-elevated); border: 1px solid rgba(130,81,238,0.3);
  border-radius: 12px; display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--accent-primary); font-size: 12px; z-index: 20;
}
.copilot-split-expand-btn:hover { background: var(--accent-purple-dim); }

/* Reading strip — fullscreen toggle button */
.copilot-rv-fs-btn {
  width: 28px; height: 28px; border-radius: 7px;
  background: rgba(255,255,255,0.04); border: 1px solid var(--border-subtle);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--text-secondary); font-size: 13px; flex-shrink: 0;
}
.copilot-rv-fs-btn:hover { background: var(--accent-purple-dim); color: var(--accent-primary); border-color: rgba(130,81,238,0.3); }

/* Home area */
.copilot-split-home {
  flex: 1; overflow-y: auto; padding: 32px 40px;
}
.copilot-split-home::-webkit-scrollbar { width: 3px; }
.copilot-split-home::-webkit-scrollbar-thumb { background: rgba(130,81,238,0.25); border-radius: 2px; }
```

---

## What NOT to change

- `app/copilot/RoadmapMap.tsx` road-rendering internals (`RoadPath`, `Checkpoint`
  SVG shapes, glass card positioning) — only the props interface and mode-switching
  logic change as described in section 4 above
- `app/copilot/TopicReadingView.tsx` — completely unchanged; it just renders inside
  `.copilot-split-right` instead of full-page
- `app/copilot/copilot-shared-ui.tsx` — unchanged
- `lib/copilot-progress.ts` — unchanged
- All API routes — unchanged
- `app/globals.css` existing classes — only additions, no deletions
- `main-content`, `container-premium`, `section-spacing` classes — removed from
  the shell (replaced by `.copilot-split-shell`) but keep these classes in globals
  since other pages use them
