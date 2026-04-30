"use client";

import { UnitPattern, PYQInsight } from "@/lib/pyq-visualization";

interface PYQInsightsProps {
  insight: PYQInsight;
  isLoading?: boolean;
}

/**
 * PYQ Insights Component
 * Displays past year question patterns and study recommendations
 */
export function PYQInsights({ insight, isLoading = false }: PYQInsightsProps) {
  if (isLoading) {
    return (
      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-1/3 rounded bg-[var(--bg-tertiary)]" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-[var(--bg-tertiary)]" />
            <div className="h-3 w-5/6 rounded bg-[var(--bg-tertiary)]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.08)] p-6">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Past Year Questions Insight
          </h2>
        </div>
      </div>

      {insight.topPriority && (
        <div className="mb-6 rounded-[10px] border border-[var(--border-subtle)] border-l-[var(--accent-blue)] bg-[var(--bg-secondary)] p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="text-3xl">{insight.emoji}</span>
            <div className="flex-1">
              <h3 className="mb-1 font-semibold text-[var(--text-primary)]">
                Top Priority Unit
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">{insight.recommendation}</p>
            </div>
          </div>
        </div>
      )}

      {insight.topUnits && insight.topUnits.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
            Study Units by Priority
          </h3>
          <div className="space-y-2">
            {insight.topUnits.map((unit, idx) => (
              <UnitCard key={unit.unitId} unit={unit} rank={idx + 1} />
            ))}
          </div>
        </div>
      )}

      {insight.studyOrder && insight.studyOrder.length > 0 && (
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
            Recommended Study Order
          </h3>
          <ol className="space-y-2">
            {insight.studyOrder.slice(0, 3).map((unit, idx) => (
              <li key={unit.unitId} className="flex items-start gap-3 text-sm">
                <span className="inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[rgba(16,163,249,0.14)] font-semibold text-[var(--accent-blue)]">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <span className="font-medium text-[var(--text-primary)]">
                    {unit.unitName}
                  </span>
                  <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">
                    {unit.frequency}% frequency • {unit.avgMarks} marks avg
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
        <p className="text-xs text-[var(--text-tertiary)]">
          <strong>Pro tip:</strong> Focus on high-frequency units first for maximum exam
          preparation ROI
        </p>
      </div>
    </div>
  );
}

/**
 * Unit Card Component
 */
interface UnitCardProps {
  unit: UnitPattern;
  rank: number;
}

function UnitCard({ unit, rank }: UnitCardProps) {
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "rising":
        return "📈";
      case "declining":
        return "📉";
      default:
        return "➡️";
    }
  };

  return (
    <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block h-5 w-5 rounded-full bg-[rgba(16,163,249,0.14)] text-center text-xs font-bold leading-5 text-[var(--accent-blue)]">
              {rank}
            </span>
            <h4 className="font-medium text-[var(--text-primary)]">{unit.unitName}</h4>
            <span className="text-lg">{getTrendIcon(unit.trend)}</span>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">
            <strong>{unit.frequency}%</strong> of exams • <strong>{unit.avgMarks}</strong> marks avg • Appeared <strong>{unit.yearsAppearedCount}</strong> years
          </p>
          {unit.topics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {unit.topics.slice(0, 2).map((topic) => (
                <span
                  key={topic}
                  className="inline-block rounded bg-[var(--bg-tertiary)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                >
                  {topic}
                </span>
              ))}
              {unit.topics.length > 2 && (
                <span className="inline-block px-2 py-0.5 text-xs text-[var(--text-tertiary)]">
                  +{unit.topics.length - 2} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
