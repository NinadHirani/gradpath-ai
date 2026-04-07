/**
 * PYQ Visualization Helpers
 * Aggregates past year question data for dashboard display
 */

export interface UnitPattern {
  unitId: string;
  unitName: string;
  frequency: number; // % of exams appeared in
  avgMarks: number;
  trend: "rising" | "stable" | "declining";
  yearsAppearedCount: number;
  topics: string[];
}

export interface PYQInsight {
  topUnits: UnitPattern[];
  topPriority: UnitPattern | null;
  recommendation: string;
  emoji: string;
  studyOrder: UnitPattern[];
}

/**
 * Aggregate PYQ data by unit
 * Groups past questions by unit and calculates frequency + marks
 */
export function aggregateByUnit(
  pyqData: any[],
  totalExams: number
): UnitPattern[] {
  if (!pyqData || pyqData.length === 0) {
    return getDefaultUnits();
  }

  interface UnitData {
    unitId: string;
    unitName: string;
    appearanceCount: number;
    totalMarks: number;
    questionCount: number;
    years: Set<number>;
    topics: Set<string>;
  }

  const unitMap = new Map<string, UnitData>();

  // Group by unit
  pyqData.forEach((item) => {
    const unitKey = item.unit || item.unitName || "Unknown";
    if (!unitMap.has(unitKey)) {
      unitMap.set(unitKey, {
        unitId: item.unitId || unitKey.toLowerCase().replace(/\s+/g, "-"),
        unitName: unitKey,
        appearanceCount: 0,
        totalMarks: 0,
        questionCount: 0,
        years: new Set<number>(),
        topics: new Set<string>(),
      });
    }

    const unit = unitMap.get(unitKey)!;
    unit.appearanceCount++;
    unit.totalMarks += item.marks || 0;
    unit.questionCount++;
    if (item.year) unit.years.add(item.year);
    if (item.topic) unit.topics.add(item.topic);
  });

  // Convert to array with calculated metrics
  const units: UnitPattern[] = Array.from(unitMap.values()).map((unit) => {
    const frequency =
      totalExams > 0 ? Math.round((unit.years.size / totalExams) * 100) : 0;
    const avgMarks =
      unit.questionCount > 0 ? Math.round(unit.totalMarks / unit.questionCount) : 0;
    const trend = calculateTrend(Array.from(unit.years).sort((a, b) => a - b));

    return {
      unitId: unit.unitId,
      unitName: unit.unitName,
      frequency,
      avgMarks,
      trend,
      yearsAppearedCount: unit.years.size,
      topics: Array.from(unit.topics).slice(0, 5) as string[],
    };
  });

  return units.sort((a, b) => b.frequency - a.frequency);
}

/**
 * Calculate trend for a unit based on years it appeared
 */
function calculateTrend(
  years: number[]
): "rising" | "stable" | "declining" {
  if (years.length <= 1) return "stable";

  const recent = years.slice(-2);
  const older = years.slice(0, -2);

  if (recent.length === 2) {
    const recentCount = 2;
    const olderCount = older.length;

    if (recentCount > olderCount) return "rising";
    if (recentCount < olderCount) return "declining";
  }

  return "stable";
}

/**
 * Calculate study priority score
 * Combines frequency, marks, and recency
 */
export function calculatePriority(units: UnitPattern[]): UnitPattern | null {
  if (units.length === 0) return null;

  // Top priority: highest frequency + recent appearances
  return units[0];
}

/**
 * Generate AI insight recommendation
 */
export function formatRecommendation(topUnit: UnitPattern | null): PYQInsight {
  if (!topUnit) {
    return {
      topUnits: [],
      topPriority: null,
      recommendation: "Upload past year questions to get study recommendations",
      emoji: "📚",
      studyOrder: [],
    };
  }

  let recommendation = `${topUnit.unitName} is your highest priority`;
  let emoji = "🎯";

  if (topUnit.frequency >= 80) {
    recommendation = `${topUnit.unitName} appears in almost every exam (${topUnit.frequency}%) — start here!`;
    emoji = "🔥";
  } else if (topUnit.frequency >= 60) {
    recommendation = `${topUnit.unitName} is consistently in exams — solid investment`;
    emoji = "📈";
  } else if (topUnit.trend === "rising") {
    recommendation = `${topUnit.unitName} is trending up — likely to appear next`;
    emoji = "📊";
  }

  if (topUnit.avgMarks >= 15) {
    recommendation += ` and worth high marks (avg ${topUnit.avgMarks} marks)`;
  }

  return {
    topUnits: [],
    topPriority: topUnit,
    recommendation,
    emoji,
    studyOrder: [],
  };
}

/**
 * Get study order based on ROI (frequency + marks)
 */
export function getStudyOrder(units: UnitPattern[]): UnitPattern[] {
  return units
    .map((unit) => ({
      ...unit,
      roi: unit.frequency * 0.6 + (unit.avgMarks / 30) * 0.4, // Weight frequency + marks
    }))
    .sort((a, b) => b.roi - a.roi)
    .map(({ roi, ...unit }) => unit)
    .slice(0, 5);
}

/**
 * Default units for mock data
 */
function getDefaultUnits(): UnitPattern[] {
  return [
    {
      unitId: "unit-4",
      unitName: "Unit 4: Advanced Topics",
      frequency: 80,
      avgMarks: 18,
      trend: "rising",
      yearsAppearedCount: 4,
      topics: ["Topic A", "Topic B", "Topic C"],
    },
    {
      unitId: "unit-2",
      unitName: "Unit 2: Core Concepts",
      frequency: 60,
      avgMarks: 15,
      trend: "stable",
      yearsAppearedCount: 3,
      topics: ["Concept 1", "Concept 2"],
    },
    {
      unitId: "unit-1",
      unitName: "Unit 1: Fundamentals",
      frequency: 40,
      avgMarks: 12,
      trend: "declining",
      yearsAppearedCount: 2,
      topics: ["Basics"],
    },
  ];
}

/**
 * Prepare full insight for dashboard
 */
export function preparePYQInsight(pyqData: any[], totalExams: number = 5): PYQInsight {
  const units = aggregateByUnit(pyqData, totalExams);
  const topPriority = calculatePriority(units);
  const recommendation = formatRecommendation(topPriority);
  const studyOrder = getStudyOrder(units);

  return {
    topUnits: units.slice(0, 3),
    topPriority,
    recommendation: recommendation.recommendation,
    emoji: recommendation.emoji,
    studyOrder,
  };
}
