"use client";

import React from "react";
import type { DifficultyLevel } from "@/lib/copilot-types";

export function DifficultyBadge({ level }: { level: DifficultyLevel }) {
  const colors: Record<DifficultyLevel, string> = {
    easy: "copilot-diff-easy",
    medium: "copilot-diff-medium",
    hard: "copilot-diff-hard",
  };
  return <span className={`copilot-diff-badge ${colors[level]}`}>{level}</span>;
}
