"use client";

import React, { useMemo, useState } from "react";
import type { StudyRoadmap, RoadmapUnit, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState, getTopicState, NodeState } from "@/lib/copilot-progress";
import { DifficultyBadge } from "./page";

interface RoadmapMapProps {
  roadmap: StudyRoadmap;
  onOpenTopic: (topic: RoadmapTopic) => void;
}

export function RoadmapMap({ roadmap, onOpenTopic }: RoadmapMapProps) {
  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);
  const [openUnitId, setOpenUnitId] = useState<string | null>(null);

  // Alternate checkpoint x-position left/right per unit index for the winding effect.
  const checkpointX = (i: number) => (i % 2 === 0 ? 80 : 320);
  const checkpointY = (i: number) => 70 + i * 160;

  return (
    <div className="copilot-map-wrap w-full max-w-[460px] mx-auto relative px-4">
      <h3 className="copilot-section-title text-lg font-bold mb-4 flex items-center gap-2">
        🗺️ Study Roadmap
      </h3>
      
      <svg
        width="100%"
        viewBox={`0 0 400 ${70 + roadmap.units.length * 160}`}
        className="copilot-map-svg overflow-visible block"
        role="img"
        aria-label={`Study roadmap for ${roadmap.subject} with ${roadmap.units.length} units`}
      >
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

// ============================================================================
// RoadPath Component
// ============================================================================

interface RoadPathProps {
  units: RoadmapUnit[];
  allTopics: RoadmapTopic[];
  checkpointX: (i: number) => number;
  checkpointY: (i: number) => number;
}

function RoadPath({ units, allTopics, checkpointX, checkpointY }: RoadPathProps) {
  if (units.length <= 1) return null;

  return (
    <>
      <defs>
        <linearGradient id="grad-current" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--accent-primary)" />
          <stop offset="100%" stopColor="var(--border-subtle)" />
        </linearGradient>
      </defs>
      {units.slice(0, -1).map((_, i) => {
        const x0 = checkpointX(i);
        const y0 = checkpointY(i);
        const x1 = checkpointX(i + 1);
        const y1 = checkpointY(i + 1);
        
        const nextUnit = units[i + 1];
        const nextState = getUnitState(nextUnit, allTopics);
        
        // M x0 y0 C x0 y0+35, x1 y1-35, x1 y1
        const pathData = `M ${x0} ${y0} C ${x0} ${y0 + 35}, ${x1} ${y1 - 35}, ${x1} ${y1}`;
        
        let strokeColor = "var(--border-subtle)";
        let strokeDash = undefined;
        
        if (nextState === "completed") {
          strokeColor = "var(--accent-primary)";
        } else if (nextState === "current") {
          strokeColor = "url(#grad-current)";
        } else {
          // locked
          strokeColor = "var(--border-subtle)";
          strokeDash = "5,5";
        }
        
        return (
          <path
            key={i}
            d={pathData}
            fill="none"
            stroke={strokeColor}
            strokeWidth="6"
            strokeDasharray={strokeDash}
            strokeLinecap="round"
          />
        );
      })}
    </>
  );
}

// ============================================================================
// Checkpoint Component
// ============================================================================

interface CheckpointProps {
  unit: RoadmapUnit;
  index: number;
  x: number;
  y: number;
  state: NodeState;
  isOpen: boolean;
  onClick: () => void;
}

function Checkpoint({ unit, index, x, y, state, isOpen, onClick }: CheckpointProps) {
  const truncateText = (text: string, maxLen = 18) => {
    if (text.length <= maxLen) return text;
    return text.slice(0, maxLen - 1) + "…";
  };

  const renderVisual = () => {
    if (state === "completed") {
      return (
        <g>
          <circle cx={x} cy={y} r="20" fill="var(--accent-primary)" stroke="var(--accent-primary)" strokeWidth="2" />
          <g transform={`translate(${x - 10}, ${y - 10})`}>
            <path
              d="M 6 10 L 9 13 L 15 7"
              fill="none"
              stroke="var(--color-canvas)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      );
    }
    if (state === "current") {
      return (
        <g>
          <circle cx={x} cy={y} r="20" fill="none" stroke="var(--accent-primary)" strokeWidth="2" className="copilot-checkpoint-pulse" />
          <circle cx={x} cy={y} r="20" fill="var(--color-canvas)" stroke="var(--accent-primary)" strokeWidth="4" />
          <circle cx={x} cy={y} r="6" fill="var(--accent-primary)" />
        </g>
      );
    }
    // locked
    return (
      <g className="opacity-50">
        <circle cx={x} cy={y} r="20" fill="var(--bg-tertiary)" stroke="var(--border-subtle)" strokeWidth="2" />
        <g transform={`translate(${x - 9}, ${y - 9})`}>
          <path
            d="M 5 8 V 5 A 3 3 0 0 1 11 5 V 8"
            fill="none"
            stroke="var(--text-secondary)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect
            x="3"
            y="7"
            width="12"
            height="8"
            rx="1.5"
            fill="var(--text-secondary)"
          />
        </g>
      </g>
    );
  };

  return (
    <g 
      className={`cursor-pointer transition-all hover:scale-105 select-none ${isOpen ? "ring-2 ring-offset-2 ring-[var(--accent-primary)]" : ""}`}
      onClick={onClick}
    >
      {renderVisual()}
      
      {/* Unit label (e.g. U1, U2) inside the circle if current/locked */}
      {state !== "completed" && (
        <text
          x={x}
          y={y + 4}
          textAnchor="middle"
          className="text-[10px] font-bold fill-[var(--text-secondary)] pointer-events-none"
        >
          {unit.unitNumber}
        </text>
      )}

      {/* Title label underneath */}
      <text
        x={x}
        y={y + 35}
        textAnchor="middle"
        className="fill-[var(--text-primary)] text-[11px] font-semibold tracking-wide pointer-events-none"
      >
        {truncateText(unit.title)}
      </text>
    </g>
  );
}

// ============================================================================
// TopicTrail Component
// ============================================================================

interface TopicTrailProps {
  unit: RoadmapUnit;
  allTopics: RoadmapTopic[];
  onOpenTopic: (topic: RoadmapTopic) => void;
}

function TopicTrail({ unit, allTopics, onOpenTopic }: TopicTrailProps) {
  return (
    <div className="copilot-trail-container mt-6 space-y-3 bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-subtle)] backdrop-blur-md shadow-lg animate-in fade-in duration-300">
      <div className="copilot-trail-header border-b border-[var(--border-subtle)] pb-2 mb-2">
        <h4 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
          Unit {unit.unitNumber}
        </h4>
        <h3 className="text-sm font-bold text-[var(--text-primary)] leading-tight">
          {unit.title}
        </h3>
      </div>
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {[...unit.topics]
          .sort((a, b) => a.recommendedOrder - b.recommendedOrder)
          .map((topic) => {
            const state = getTopicState(topic, allTopics);
            const isLocked = state === "locked";
            
            return (
              <div
                key={topic.id}
                onClick={() => !isLocked && onOpenTopic(topic)}
                className={`copilot-trail-card flex items-center justify-between p-3 rounded-xl border transition-all ${
                  isLocked 
                    ? "border-[var(--border-subtle)] bg-[var(--bg-tertiary)] opacity-50 cursor-not-allowed" 
                    : state === "current"
                      ? "border-[var(--accent-primary)] bg-[var(--accent-purple-dim)] hover:translate-x-1 cursor-pointer"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] hover:translate-x-1 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-3">
                  <TopicStateIndicator state={state} />
                  <div>
                    <span className="text-xs text-[var(--text-tertiary)] font-mono mr-1.5">
                      #{topic.recommendedOrder}
                    </span>
                    <span className={`text-sm font-medium text-[var(--text-primary)] ${state === "completed" ? "line-through text-[var(--text-secondary)] opacity-70" : ""}`}>
                      {topic.name}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DifficultyBadge level={topic.difficulty} />
                  <span className="text-xs text-[var(--text-tertiary)] font-mono">
                    {topic.estimatedMinutes}m
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

// ============================================================================
// TopicStateIndicator Component
// ============================================================================

function TopicStateIndicator({ state }: { state: NodeState }) {
  if (state === "completed") {
    return (
      <div className="w-5 h-5 rounded-full bg-[var(--accent-primary)] flex items-center justify-center flex-shrink-0">
        <svg className="w-3 h-3 text-[var(--color-canvas)]" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </div>
    );
  }
  if (state === "current") {
    return (
      <div className="relative w-5 h-5 flex items-center justify-center flex-shrink-0">
        <div className="absolute w-5 h-5 rounded-full border border-[var(--accent-primary)] animate-ping opacity-75" />
        <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)]" />
      </div>
    );
  }
  // locked
  return (
    <div className="w-5 h-5 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-subtle)] flex-shrink-0">
      <svg className="w-2.5 h-2.5 text-[var(--text-secondary)]" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
      </svg>
    </div>
  );
}
