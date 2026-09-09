import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { getUserProfile, updateUserProfile } from "@/lib/user-profile-json";
import { saveUserInsights } from "@/lib/dashboard-store";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { runFullPipeline, saveActiveRoadmap } from "@/lib/copilot-engine";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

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
    const semester = typeof body?.semester === "string" ? body.semester.trim() : "";
    const goal = typeof body?.goal === "string" ? body.goal.trim() : "";
    const subjects = Array.isArray(body?.subjects)
      ? body.subjects.filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
      : [];
    const nextExamDate = typeof body?.nextExamDate === "string" ? body.nextExamDate.trim() : "";

    const skip = Boolean(body?.skip);

    if (!skip && (!name || !university || subjects.length === 0)) {
      return NextResponse.json(
        { success: false, error: "name, university and at least one subject are required" },
        { status: 400 }
      );
    }

    const userId = auth.userId;
    const profile = getUserProfile(userId);
    updateUserProfile(userId, {
      ...profile,
      ...(skip ? {} : { name, university }),
      onboarding_complete: true,
    });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    let email = "";
    let supabaseServer: ReturnType<typeof createServerClient> | null = null;

    if (supabaseUrl && supabaseAnonKey && !supabaseUrl.startsWith('[') && supabaseUrl.startsWith('http')) {
      const cookieStore = await cookies();
      supabaseServer = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() { return cookieStore.getAll(); },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
            } catch {}
          },
        },
      });

      const { data: { user } } = await supabaseServer.auth.getUser();
      email = user?.email || "";
    }

    const dbClient = supabaseAdmin || supabaseServer;

    const { data: dbProfile } = await dbClient
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    const currentPrefs = dbProfile?.preferences as Record<string, any> || {};
    const existingRepeatedQuestions = dbProfile?.repeated_questions || [];
    const existingLearningPatterns = dbProfile?.learning_patterns as Record<string, any> || {};

    const { error: upsertError } = await dbClient.from("user_profiles").upsert({
      user_id: userId,
      email: email || dbProfile?.email || "",
      onboarding_complete: true,
      weak_topics: skip ? [] : subjects,
      preferences: {
        ...currentPrefs,
        onboarding_complete: true,
        ...(skip ? {} : {
          full_name: name,
          university,
          semester,
          primary_goal: goal,
          subjects,
        }),
      },
      repeated_questions: existingRepeatedQuestions,
      learning_patterns: {
        ...existingLearningPatterns,
        difficultConcepts: skip ? (existingLearningPatterns.difficultConcepts || []) : subjects,
        averageSessionLength: existingLearningPatterns.averageSessionLength || 0,
        totalSessions: existingLearningPatterns.totalSessions || 0,
      },
    }, { onConflict: "user_id" });

    if (upsertError) {
      console.error("[Onboarding Complete API] Supabase upsert error:", upsertError);
      return NextResponse.json(
        { success: false, error: `Supabase upsert error: ${upsertError.message} (Code: ${upsertError.code})` },
        { status: 500 }
      );
    }

    if (!skip) {
      await saveUserInsights(userId, {
        nextExamDate: nextExamDate || null,
        activeRoadmapSubject: subjects[0] || null,
        activeRoadmapUnit: 1,
        activeRoadmapTotalUnits: null,
      });

      const firstSubject = subjects[0];
      if (firstSubject) {
        void preGenerateRoadmap(userId, firstSubject, university).catch((error) => {
          console.warn("[Onboarding] roadmap pre-generation skipped:", error);
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to save onboarding" },
      { status: 500 }
    );
  }
}
