import { NextRequest, NextResponse } from "next/server";
import { getPYQStore } from "@/lib/pyq/store";
import { buildClusterAnalysis } from "@/lib/pyq/analysis-service";
import type { QuestionCluster } from "@/lib/pyq/types";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveRequestUserId(request, { allowAnonymousInDev: false });
    if (!auth.ok) return auth.response;

    // The legacy shared catalogue is not an owner-scoped upload store. Keep it off until source rights and privacy are verified.
    if (process.env.GRADPATH_PUBLIC_PYQ_CATALOG_APPROVED !== "true") return NextResponse.json({ error: "Shared catalogue not enabled. Use your own past-paper analysis." }, { status: 503 });
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get("subject")?.trim();

    if (!subject) {
      return NextResponse.json(
        { error: "subject query parameter is required" },
        { status: 400 }
      );
    }

    const store = getPYQStore();
    const groups = await store.getConsolidatedGroups(subject);

    if (groups.length === 0) {
      const questions = await store.getBySubject(subject);
      if (questions.length === 0) {
        return NextResponse.json({ patterns: [], topTopics: [] });
      }

      const topicMap = new Map<string, number>();
      for (const question of questions) {
        topicMap.set(question.topic, (topicMap.get(question.topic) || 0) + 1);
      }

      const topTopics = Array.from(topicMap.entries())
        .map(([topic, frequency]) => ({ topic, frequency }))
        .sort((a, b) => b.frequency - a.frequency)
        .slice(0, 10);

      const patterns = questions.slice(0, 20).map((question) => ({
        canonicalQuestion: question.questionText,
        frequency: 1,
        yearsAsked: [String(question.year)],
        probabilityScore: 0.5,
        averageMarks: question.marks,
      }));

      return NextResponse.json({ patterns, topTopics, subject });
    }

    const clusters: QuestionCluster[] = groups.map((group) => ({
      id: group.id || group.canonicalQuestion,
      subject: subject,
      canonicalQuestion: group.canonicalQuestion,
      normalizedQuestion: group.canonicalQuestion.toLowerCase().trim(),
      frequency: group.askedCount,
      yearsAsked: group.askedYears.map(String),
      marksValues: group.occurrences?.map((occ) => occ.marks) || [group.marks],
      averageMarks: group.marks,
      questionIds: group.occurrences?.map((occ) => occ.pyqId || "").filter(Boolean) || [],
      sampleVariants: group.occurrences?.map((occ) => occ.questionText).slice(0, 3) || [],
    }));

    const analysis = buildClusterAnalysis(clusters);

    return NextResponse.json({
      subject,
      patterns: analysis.questionAnalytics.map((item) => ({
        canonicalQuestion: item.canonicalQuestion,
        frequency: item.frequency,
        yearsAsked: item.yearsAsked,
        probabilityScore: item.probabilityScore,
        averageMarks: item.averageMarks,
      })),
      topTopics: analysis.mostImportantTopics.map((item) => ({
        topic: item.topic,
        frequency: item.frequency,
      })),
    });
  } catch (error) {
    console.error("[PYQ Patterns API] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch PYQ patterns" },
      { status: 500 }
    );
  }
}
