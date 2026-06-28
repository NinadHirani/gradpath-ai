import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { getUserProfile, updateUserProfile } from "@/lib/user-profile-json";
import { saveUserInsights } from "@/lib/dashboard-store";
import { supabase } from "@/lib/supabase";
import { runFullPipeline, saveActiveRoadmap } from "@/lib/copilot-engine";

const ONBOARDING_ROADMAP_TIMEOUT_MS = 60 * 1000;

async function preGenerateRoadmap(userId: string, subject: string, university: string): Promise<void> {
  const query = `${subject}, ${university}`;
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("roadmap pre-generation timed out")), ONBOARDING_ROADMAP_TIMEOUT_MS);
  });

  const pipelineResult = await Promise.race([
    runFullPipeline(query),
    timeoutPromise,
  ]) as Awaited<ReturnType<typeof runFullPipeline>>;
  const { roadmap } = pipelineResult;
  await saveActiveRoadmap(userId, roadmap, subject);
}

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const university = typeof body?.university === "string" ? body.university.trim() : "";
    const subjects = Array.isArray(body?.subjects)
      ? body.subjects.filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
      : [];
    const nextExamDate = typeof body?.nextExamDate === "string" ? body.nextExamDate.trim() : "";
    const showToRecruiters = Boolean(body?.showToRecruiters);

    if (!name || !university || subjects.length === 0) {
      return NextResponse.json(
        { success: false, error: "name, university and at least one subject are required" },
        { status: 400 }
      );
    }

    const userId = auth.userId;
    const profile = getUserProfile(userId);
    updateUserProfile(userId, {
      ...profile,
      name,
      university,
      onboarding_complete: true,
    });

    try {
      await supabase.from("user_profiles").upsert({
        user_id: userId,
        weak_topics: subjects,
        onboarding_complete: true,
        show_to_recruiters: showToRecruiters,
        repeated_questions: [],
        learning_patterns: {
          repeatedQuestions: [],
          difficultConcepts: subjects,
          averageSessionLength: 0,
          totalSessions: 0,
        },
      });
    } catch {
      // Non-blocking fallback; profile JSON already saved.
    }

    await saveUserInsights(userId, {
      nextExamDate: nextExamDate || null,
      activeRoadmapSubject: subjects[0] || null,
      activeRoadmapUnit: 1,
      activeRoadmapTotalUnits: null,
    });

    // Fire-and-forget roadmap generation so onboarding response stays fast.
    const firstSubject = subjects[0];
    if (firstSubject) {
      void preGenerateRoadmap(userId, firstSubject, university).catch((error) => {
        console.warn("[Onboarding] roadmap pre-generation skipped:", error);
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to save onboarding" },
      { status: 500 }
    );
  }
}
