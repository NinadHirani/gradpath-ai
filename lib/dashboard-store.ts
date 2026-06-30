import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getCached, invalidateCache, setCached } from "@/lib/intelligence-cache";
import { getUserProfile, updateUserProfile } from "@/lib/user-profile-json";

// Use the admin (service role) client when available for server-side calls,
// falling back to the browser client for client-side usage.
const dbClient = supabaseAdmin || supabase;

export interface DashboardInsights {
  learningVelocity: "up" | "down" | "stable" | null;
  retentionScore: number | null;
  mostStudiedSubject: string | null;
  weakestSubject: string | null;
  lastUpdated: number;
}

export interface UserInsights {
  learningVelocity: "up" | "down" | "stable" | null;
  retentionScore: number | null;
  mostStudiedSubject: string | null;
  weakestSubject: string | null;
  targetRole: string | null;
  alignedSubjects: string[];
  gapSkills: string[];
  activeRoadmapSubject: string | null;
  activeRoadmapUnit: number | null;
  activeRoadmapTotalUnits: number | null;
  nextExamDate: string | null;
  updatedAt: string;
}

const USER_INSIGHTS_TTL = 5 * 60 * 1000;

function normalizeInsights(insights: DashboardInsights): DashboardInsights {
  return {
    learningVelocity: insights.learningVelocity,
    retentionScore:
      typeof insights.retentionScore === "number" && Number.isFinite(insights.retentionScore)
        ? Math.max(0, Math.min(100, Math.round(insights.retentionScore)))
        : null,
    mostStudiedSubject: insights.mostStudiedSubject || null,
    weakestSubject: insights.weakestSubject || null,
    lastUpdated: Number.isFinite(insights.lastUpdated) ? insights.lastUpdated : Date.now(),
  };
}

function toUserInsights(partial: Partial<UserInsights>): Partial<UserInsights> {
  return {
    learningVelocity: partial.learningVelocity ?? null,
    retentionScore:
      typeof partial.retentionScore === "number" && Number.isFinite(partial.retentionScore)
        ? Math.max(0, Math.min(100, Math.round(partial.retentionScore)))
        : partial.retentionScore ?? null,
    mostStudiedSubject: partial.mostStudiedSubject ?? null,
    weakestSubject: partial.weakestSubject ?? null,
    targetRole: partial.targetRole ?? null,
    alignedSubjects: partial.alignedSubjects ?? [],
    gapSkills: partial.gapSkills ?? [],
    activeRoadmapSubject: partial.activeRoadmapSubject ?? null,
    activeRoadmapUnit: partial.activeRoadmapUnit ?? null,
    activeRoadmapTotalUnits: partial.activeRoadmapTotalUnits ?? null,
    nextExamDate: partial.nextExamDate ?? null,
  };
}

export async function saveUserInsights(userId: string, insights: Partial<UserInsights>): Promise<void> {
  if (!userId) return;

  const normalized = toUserInsights(insights);
  const updatedAt = new Date().toISOString();

  try {
    const { error } = await dbClient.from("user_insights").upsert({
      user_id: userId,
      learning_velocity: normalized.learningVelocity,
      retention_score: normalized.retentionScore,
      most_studied_subject: normalized.mostStudiedSubject,
      weakest_subject: normalized.weakestSubject,
      target_role: normalized.targetRole,
      aligned_subjects: normalized.alignedSubjects,
      gap_skills: normalized.gapSkills,
      active_roadmap_subject: normalized.activeRoadmapSubject,
      active_roadmap_unit: normalized.activeRoadmapUnit,
      active_roadmap_total_units: normalized.activeRoadmapTotalUnits,
      next_exam_date: normalized.nextExamDate,
      updated_at: updatedAt,
    });

    if (!error) {
      invalidateCache(userId, "userInsights");
      return;
    }
  } catch {
    // Fallback below.
  }

  // Local fallback for environments without user_insights table.
  const profile = getUserProfile(userId);
  updateUserProfile(userId, {
    ...profile,
    preferences: {
      ...(profile.preferences || {}),
      userInsights: {
        ...(profile.preferences?.userInsights || {}),
        ...normalized,
        updatedAt,
      },
    },
  });
  invalidateCache(userId, "userInsights");
}

export async function getUserInsights(userId: string): Promise<UserInsights | null> {
  if (!userId) return null;

  const cached = getCached<UserInsights>(userId, "userInsights");
  if (cached) return cached;

  try {
    const { data, error } = await dbClient
      .from("user_insights")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (!error && data) {
      const normalized: UserInsights = {
        learningVelocity: data.learning_velocity,
        retentionScore: data.retention_score,
        mostStudiedSubject: data.most_studied_subject,
        weakestSubject: data.weakest_subject,
        targetRole: data.target_role,
        alignedSubjects: data.aligned_subjects || [],
        gapSkills: data.gap_skills || [],
        activeRoadmapSubject: data.active_roadmap_subject,
        activeRoadmapUnit: data.active_roadmap_unit,
        activeRoadmapTotalUnits: data.active_roadmap_total_units,
        nextExamDate: data.next_exam_date,
        updatedAt: data.updated_at || new Date(0).toISOString(),
      };
      setCached(userId, "userInsights", normalized, USER_INSIGHTS_TTL);
      return normalized;
    }
  } catch {
    // Fallback below.
  }

  try {
    const profile = getUserProfile(userId);
    const stored = profile.preferences?.userInsights as UserInsights | undefined;
    if (!stored) return null;

    const normalized: UserInsights = {
      learningVelocity: stored.learningVelocity ?? null,
      retentionScore: stored.retentionScore ?? null,
      mostStudiedSubject: stored.mostStudiedSubject ?? null,
      weakestSubject: stored.weakestSubject ?? null,
      targetRole: stored.targetRole ?? null,
      alignedSubjects: stored.alignedSubjects || [],
      gapSkills: stored.gapSkills || [],
      activeRoadmapSubject: stored.activeRoadmapSubject ?? null,
      activeRoadmapUnit: stored.activeRoadmapUnit ?? null,
      activeRoadmapTotalUnits: stored.activeRoadmapTotalUnits ?? null,
      nextExamDate: stored.nextExamDate ?? null,
      updatedAt: stored.updatedAt || new Date(0).toISOString(),
    };
    setCached(userId, "userInsights", normalized, USER_INSIGHTS_TTL);
    return normalized;
  } catch {
    return null;
  }
}

export async function saveDashboardInsights(userId: string, insights: DashboardInsights): Promise<void> {
  const normalized = normalizeInsights(insights);
  await saveUserInsights(userId, {
    learningVelocity: normalized.learningVelocity,
    retentionScore: normalized.retentionScore,
    mostStudiedSubject: normalized.mostStudiedSubject,
    weakestSubject: normalized.weakestSubject,
  });
}

export async function getDashboardInsights(userId: string): Promise<DashboardInsights | null> {
  const insights = await getUserInsights(userId);
  if (!insights) return null;

  return normalizeInsights({
    learningVelocity: insights.learningVelocity,
    retentionScore: insights.retentionScore,
    mostStudiedSubject: insights.mostStudiedSubject,
    weakestSubject: insights.weakestSubject,
    lastUpdated: Date.parse(insights.updatedAt) || Date.now(),
  });
}
