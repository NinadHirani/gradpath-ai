import { supabase } from './supabase';

/**
 * Fetch PYQ patterns from Supabase
 * Returns aggregated data by unit
 */
export async function getPYQPatterns(userId: string, subject?: string) {
  try {
    // Query pyq_questions table for this user/subject
    let query = supabase
      .from('pyq_questions')
      .select('id, unit, marks, year, topic, question')
      .eq('user_id', userId);

    if (subject) {
      query = query.eq('subject', subject);
    }

    const { data: questions, error } = await query.order('year', { ascending: false });

    if (error || !questions || questions.length === 0) {
      return getDefaultPYQPatterns();
    }

    // Aggregate by unit
    const unitMap = new Map<string, any>();
    const years = new Set<number>();

    questions.forEach((q: any) => {
      if (q.year) years.add(q.year);

      const unitKey = q.unit || 'Unit Unknown';
      if (!unitMap.has(unitKey)) {
        unitMap.set(unitKey, {
          unitId: (q.unit || 'unknown').toLowerCase().replace(/\s+/g, '-'),
          unitName: unitKey,
          appearanceCount: 0,
          totalMarks: 0,
          questionCount: 0,
          yearsAppeared: new Set<number>(),
          topics: new Set<string>(),
        });
      }

      const unit = unitMap.get(unitKey);
      unit.appearanceCount++;
      unit.totalMarks += q.marks || 0;
      unit.questionCount++;
      if (q.year) unit.yearsAppeared.add(q.year);
      if (q.topic) unit.topics.add(q.topic);
    });

    // Transform to response format
    const totalYears = Math.max(years.size, 1);
    const patterns = Array.from(unitMap.values()).map((unit) => ({
      unitId: unit.unitId,
      unitName: unit.unitName,
      frequency: Math.round((unit.yearsAppeared.size / totalYears) * 100),
      avgMarks: Math.round(unit.totalMarks / Math.max(unit.questionCount, 1)),
      yearsAppearedCount: unit.yearsAppeared.size,
      topics: Array.from(unit.topics).slice(0, 3),
    }));

    return {
      patterns: patterns.sort((a, b) => b.frequency - a.frequency),
      totalExams: totalYears,
      subject: subject || 'General',
    };
  } catch (error) {
    console.error('[PYQ Patterns] Error:', error);
    return getDefaultPYQPatterns();
  }
}

/**
 * Default PYQ patterns for demo/fallback
 */
function getDefaultPYQPatterns() {
  return {
    patterns: [
      {
        unitId: 'unit-4',
        unitName: 'Unit 4: Advanced Topics',
        frequency: 80,
        avgMarks: 18,
        yearsAppearedCount: 4,
        topics: ['Complex Analysis', 'Transformations'],
      },
      {
        unitId: 'unit-2',
        unitName: 'Unit 2: Core Concepts',
        frequency: 60,
        avgMarks: 15,
        yearsAppearedCount: 3,
        topics: ['Fundamentals', 'Key Principles'],
      },
      {
        unitId: 'unit-1',
        unitName: 'Unit 1: Basics',
        frequency: 40,
        avgMarks: 12,
        yearsAppearedCount: 2,
        topics: ['Introduction', 'Basics'],
      },
    ],
    totalExams: 5,
    subject: 'Mathematics',
  };
}
