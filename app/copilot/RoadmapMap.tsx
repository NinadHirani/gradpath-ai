"use client";

import React, { useMemo } from "react";
import type { StudyRoadmap, RoadmapUnit, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState, getTopicState } from "@/lib/copilot-progress";
import { DifficultyBadge } from "./copilot-shared-ui";

interface RoadmapMapProps {
  roadmap: StudyRoadmap;
  onOpenTopic: (topic: RoadmapTopic) => void;
  mode: "road" | "trail";
  // road mode only
  onUnitClick?: (unitId: string) => void;
  // trail mode only
  activeUnitId?: string;
  onBack?: () => void;
  hideTopBar?: boolean;
}

export function RoadmapMap({ roadmap, onOpenTopic, mode, onUnitClick, activeUnitId, onBack, hideTopBar = false }: RoadmapMapProps) {
  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);

  if (mode === "trail" && activeUnitId) {
    const unit = roadmap.units.find((u) => u.id === activeUnitId)!;
    return <TopicTrail unit={unit} allTopics={allTopics} onOpenTopic={onOpenTopic} />;
  }

  // Road mode — snake path, glass cards, checkpoint nodes
  const checkpointX = (i: number) => (i % 2 === 0 ? 55 : 225);
  const checkpointY = (i: number) => 50 + i * 180;
  const svgHeight = 50 + roadmap.units.length * 180;

  const completedCount = allTopics.filter((t) => t.status === "completed").length;
  const pct = allTopics.length > 0 ? Math.round((completedCount / allTopics.length) * 100) : 0;

  return (
    <div className="copilot-map-root py-4">
      {/* Top bar (only if not hidden) */}
      {!hideTopBar && (
        <div className="copilot-map-topbar">
          <div className="copilot-map-subject">
            <div className="copilot-map-subject-title">{roadmap.subject}</div>
            <div className="copilot-map-subject-sub">
              {roadmap.units.length} units &middot; {roadmap.totalEstimatedHours || 0}h total
            </div>
          </div>
          <div className="copilot-map-pct">{pct}%</div>
        </div>
      )}

      {/* Road SVG + Glass cards together */}
      <div className="copilot-map-stage" style={{ height: svgHeight }}>
        <svg
          width="100%"
          viewBox={`0 0 280 ${svgHeight}`}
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

          <RoadPath
            units={roadmap.units}
            allTopics={allTopics}
            checkpointX={checkpointX}
            checkpointY={checkpointY}
          />

          {roadmap.units.map((unit, i) => (
            <Checkpoint
              key={unit.id}
              unit={unit}
              index={i}
              x={checkpointX(i)}
              y={checkpointY(i)}
              state={getUnitState(unit, allTopics, roadmap)}
              isOpen={false}
              onClick={() => onUnitClick?.(unit.id)}
            />
          ))}
        </svg>

        {/* Glass label cards — positioned beside each checkpoint without horizontal overflow */}
        {roadmap.units.map((unit, i) => {
          const cx = checkpointX(i);
          const cy = checkpointY(i);
          const unitState = getUnitState(unit, allTopics, roadmap);
          const completedTopics = unit.topics.filter((t) => t.status === "completed").length;

          const cardOnRight = cx < 140;
          const cardLeft = cardOnRight ? "88px" : "10px";
          const cardRight = cardOnRight ? "10px" : "88px";
          const topPct = (cy / svgHeight) * 100;

          return (
            <div
              key={unit.id}
              className={`copilot-map-card ${unitState === "current" ? "active" : ""} ${
                unitState === "locked" ? "locked" : ""
              }`}
              style={{
                position: "absolute",
                top: `calc(${topPct}% - 26px)`,
                left: cardLeft,
                right: cardRight,
                maxWidth: 180,
              }}
              onClick={() =>
                unitState !== "locked" && onUnitClick?.(unit.id)
              }
            >
              <div className="copilot-map-card-num">Unit {unit.unitNumber}</div>
              <div className="copilot-map-card-name" style={{ wordBreak: "break-word" }}>{unit.title}</div>
              <div className="copilot-map-card-meta">
                {unitState === "completed" &&
                  `Completed · ${unit.topics.length}/${unit.topics.length}`}
                {unitState === "current" &&
                  `In progress · ${completedTopics}/${unit.topics.length} done`}
                {unitState === "locked" && "Locked"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface RoadPathProps {
  units: RoadmapUnit[];
  allTopics: RoadmapTopic[];
  checkpointX: (i: number) => number;
  checkpointY: (i: number) => number;
}

function RoadPath({ units, checkpointX, checkpointY }: RoadPathProps) {
  if (units.length <= 1) return null;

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
      <path
        d={d}
        fill="none"
        stroke="url(#copilot-road-grad)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      {/* Dashed centre line overlay */}
      <path
        d={d}
        fill="none"
        stroke="rgba(255,255,255,0.15)"
        strokeWidth="2"
        strokeDasharray="4 14"
        strokeLinecap="round"
      />
    </>
  );
}

interface CheckpointProps {
  unit: RoadmapUnit;
  index: number;
  x: number;
  y: number;
  state: "completed" | "current" | "locked";
  isOpen: boolean;
  onClick: () => void;
}

function Checkpoint({ unit, x, y, state, onClick }: CheckpointProps) {
  if (state === "completed") {
    return (
      <g onClick={onClick} style={{ cursor: "pointer" }}>
        <circle cx={x} cy={y} r="20" fill="#8251ee" />
        <path
          d={`M ${x - 7} ${y} L ${x - 2} ${y + 5} L ${x + 8} ${y - 6}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (state === "current") {
    return (
      <g onClick={onClick} style={{ cursor: "pointer" }}>
        <circle cx={x} cy={y} r="20" fill="none" stroke="#8251ee" strokeWidth="2" opacity="0.35">
          <animate attributeName="r" values="20;30;20" dur="2.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0;0.4" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx={x} cy={y} r="20" fill="var(--color-surface-card)" stroke="#8251ee" strokeWidth="2.5" />
        <text
          x={x}
          y={y + 4}
          textAnchor="middle"
          fill="var(--color-primary)"
          fontSize="11"
          fontWeight="700"
          fontFamily="-apple-system, Inter, sans-serif"
        >
          {unit.unitNumber}
        </text>
      </g>
    );
  }

  return (
    <g opacity="0.45">
      <circle cx={x} cy={y} r="18" fill="var(--copilot-surface-2)" stroke="var(--copilot-border-1)" strokeWidth="1.5" />
      <path
        d={`M ${x - 5} ${y + 1} h10 v7 h-10 z`}
        fill="none"
        stroke="var(--copilot-text-3)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d={`M ${x - 3} ${y + 1} v-3 a3 3 0 0 1 6 0 v3`}
        fill="none"
        stroke="var(--copilot-text-3)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </g>
  );
}

interface TopicTrailProps {
  unit: RoadmapUnit;
  allTopics: RoadmapTopic[];
  onOpenTopic: (topic: RoadmapTopic) => void;
  onClose?: () => void;
}

function TopicTrail({ unit, allTopics, onOpenTopic, onClose }: TopicTrailProps) {
  const sorted = [...unit.topics].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
  const completedCount = sorted.filter((t) => t.status === "completed").length;
  const progressPct = sorted.length > 0 ? (completedCount / sorted.length) * 100 : 0;

  return (
    <div className="copilot-trail-root">
      <div className="copilot-trail-header">
        {onClose && (
          <button className="copilot-trail-back text-xs font-semibold px-2.5 py-1 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800/40" onClick={onClose}>
            ← Road
          </button>
        )}
        <div className="copilot-trail-unit-info">
          <div className="copilot-trail-unit-title">
            Unit {unit.unitNumber} — {unit.title}
          </div>
          <div className="copilot-trail-unit-meta">
            {completedCount} of {sorted.length} topics completed
          </div>
        </div>
      </div>

      <div className="copilot-trail-progbar">
        <div className="copilot-trail-progfill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="copilot-trail-list">
        <div className="copilot-trail-spine" />
        {sorted.map((topic, idx) => {
          const state = getTopicState(topic, allTopics);
          return (
            <div key={topic.id} className={`copilot-trail-item state-${state}`}>
              <div className={`copilot-trail-dot dot-${state}`}>
                {state === "completed" && (
                  <span style={{ color: "#ffffff", fontSize: 13, fontWeight: 700 }}>✓</span>
                )}
                {state === "current" && (
                  <span style={{ color: "#a99bff", fontSize: 11, fontWeight: 700 }}>
                    {idx + 1}
                  </span>
                )}
                {state === "locked" && <span style={{ fontSize: 12 }}>🔒</span>}
              </div>
              <div
                className={`copilot-trail-card card-${state}`}
                onClick={() => state !== "locked" && onOpenTopic(topic)}
              >
                <div className="copilot-trail-card-name">{topic.name}</div>
                <div className="copilot-trail-card-meta">
                  <DifficultyBadge level={topic.difficulty} />
                  <span className="copilot-trail-card-time">{topic.estimatedMinutes}m</span>
                  {state === "locked" && (
                    <span className="copilot-trail-card-lock">Complete previous topic first</span>
                  )}
                  {state === "current" && (
                    <span className="copilot-trail-card-action">Tap to study →</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="copilot-trail-footer">
        {sorted.find((t) => getTopicState(t, allTopics) === "current") && (
          <button
            className="copilot-trail-cta"
            onClick={() => {
              const next = sorted.find((t) => getTopicState(t, allTopics) === "current");
              if (next) onOpenTopic(next);
            }}
          >
            Continue studying →
          </button>
        )}
      </div>
    </div>
  );
}
