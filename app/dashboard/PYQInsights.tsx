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
      <div className="rounded-lg border-2 border-slate-200 bg-slate-50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-1/3 rounded bg-slate-300" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-slate-300" />
            <div className="h-3 w-5/6 rounded bg-slate-300" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl">📊</span>
          <h2 className="text-lg font-semibold text-slate-900">
            Past Year Questions Insight
          </h2>
        </div>
      </div>

      {/* Main Recommendation Card */}
      {insight.topPriority && (
        <div className="mb-6 rounded-lg bg-white border-l-4 border-blue-500 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="text-3xl">{insight.emoji}</span>
            <div className="flex-1">
              <h3 className="font-semibold text-slate-900 mb-1">
                Top Priority Unit
              </h3>
              <p className="text-sm text-slate-700">{insight.recommendation}</p>
            </div>
          </div>
        </div>
      )}

      {/* Priority Units Grid */}
      {insight.topUnits && insight.topUnits.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Study Units by Priority
          </h3>
          <div className="space-y-2">
            {insight.topUnits.map((unit, idx) => (
              <UnitCard key={unit.unitId} unit={unit} rank={idx + 1} />
            ))}
          </div>
        </div>
      )}

      {/* Study Order */}
      {insight.studyOrder && insight.studyOrder.length > 0 && (
        <div className="rounded-lg bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Recommended Study Order
          </h3>
          <ol className="space-y-2">
            {insight.studyOrder.slice(0, 3).map((unit, idx) => (
              <li key={unit.unitId} className="flex items-start gap-3 text-sm">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-semibold flex-shrink-0">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <span className="font-medium text-slate-900">
                    {unit.unitName}
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {unit.frequency}% frequency • {unit.avgMarks} marks avg
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Pro Tip */}
      <div className="mt-4 pt-4 border-t border-blue-200">
        <p className="text-xs text-slate-600">
          💡 <strong>Pro tip:</strong> Focus on high-frequency units first for maximum exam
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
    <div className="rounded-lg bg-white border border-slate-200 p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold text-center leading-5">
              {rank}
            </span>
            <h4 className="font-medium text-slate-900">{unit.unitName}</h4>
            <span className="text-lg">{getTrendIcon(unit.trend)}</span>
          </div>
          <p className="text-xs text-slate-600">
            <strong>{unit.frequency}%</strong> of exams • <strong>{unit.avgMarks}</strong> marks avg • Appeared <strong>{unit.yearsAppearedCount}</strong> years
          </p>
          {unit.topics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {unit.topics.slice(0, 2).map((topic) => (
                <span
                  key={topic}
                  className="inline-block px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-700"
                >
                  {topic}
                </span>
              ))}
              {unit.topics.length > 2 && (
                <span className="inline-block px-2 py-0.5 text-xs text-slate-600">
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
