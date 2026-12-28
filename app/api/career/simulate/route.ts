import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { createRateLimiter } from "@/lib/rate-limiter";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getUserProfile } from "@/lib/user-profile-json";
import { llmCompleteJSON } from "@/lib/llm-provider";
import {
  calculateLocalReadiness,
  getReadinessLabel,
  saveCareerProfile,
  CareerSimulationResult,
  ROLE_DEFINITIONS
} from "@/lib/career-engine";

export const dynamic = 'force-dynamic';

const limiter = createRateLimiter({ maxRequests: 25, windowMs: 60 * 1000 });

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  const rl = limiter.check(auth.userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many simulation requests. Please slow down.", retryAfter: rl.retryAfterSecs },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  try {
    const body = await request.json();
    const targetRole = typeof body?.targetRole === "string" ? body.targetRole.trim().slice(0, 200) : "Frontend Engineer";
    const customKnownSkills: string[] = Array.isArray(body?.knownSkills)
      ? body.knownSkills.filter((s: unknown): s is string => typeof s === "string").slice(0, 50).map((s: string) => s.slice(0, 150))
      : [];
    const simulatedSkills: string[] = Array.isArray(body?.simulatedSkills)
      ? body.simulatedSkills.filter((s: unknown): s is string => typeof s === "string").slice(0, 50).map((s: string) => s.slice(0, 150))
      : [];

    const blocked = await reserveFeatureAttempt(auth.userId, "roadmaps_generated");
    if (blocked) return blocked;

    // 1. Fetch user academic profile context from Supabase or local fallback
    const dbClient = supabaseAdmin || supabase;
    let university = "";
    let semester = "";
    let dbSubjects: string[] = [];
    let strongTopics: string[] = [];
    let weakTopics: string[] = [];
    let uploadedDocTitles: string[] = [];

    try {
      const { data: profile } = await dbClient
        .from("user_profiles")
        .select("preferences, strong_topics, weak_topics")
        .eq("user_id", auth.userId)
        .maybeSingle();

      if (profile) {
        strongTopics = profile.strong_topics || [];
        weakTopics = profile.weak_topics || [];
        const prefs = profile.preferences as Record<string, any> || {};
        university = prefs.university || "";
        semester = prefs.semester || "";
        dbSubjects = Array.isArray(prefs.subjects) ? prefs.subjects : [];
      }
    } catch {
      // Local fallback
      const local = getUserProfile(auth.userId);
      const prefs = local.preferences as Record<string, any> || {};
      university = prefs.university || "";
      semester = prefs.semester || "";
      dbSubjects = Array.isArray(prefs.subjects) ? prefs.subjects : [];
    }

    try {
      const { data: docs } = await dbClient
        .from("documents")
        .select("file_name")
        .eq("user_id", auth.userId)
        .limit(10);
      if (docs) {
        uploadedDocTitles = docs.map(d => d.file_name.replace(/\.[^/.]+$/, ""));
      }
    } catch {
      // Silently continue if documents table query fails
    }

    // Combine all known signals into a comprehensive skillset
    const combinedKnownSkills = Array.from(new Set([
      ...dbSubjects,
      ...strongTopics,
      ...weakTopics,
      ...uploadedDocTitles,
      ...customKnownSkills
    ])).filter((s): s is string => typeof s === 'string' && !!s).slice(0, 80).map(s => s.slice(0, 150));

    // If student has no known skills at all yet, provide standard CS foundation signals
    const effectiveKnownSkills = combinedKnownSkills.length > 0
      ? combinedKnownSkills
      : ["Programming Fundamentals", "Data Structures", "Database Basics", "Web Technology", "Computer Networks"];

    let simulationResult: CareerSimulationResult | null = null;

    // 2. Try AI-powered simulation using Groq / OpenAI
    try {
      const prompt = `You are an elite academic career advisor and technical recruiter.
A student is evaluating their academic and practical readiness for the target role: "${targetRole}".

STUDENT ACADEMIC PROFILE:
- University: ${String(university || "Engineering & Computer Science University").slice(0, 200)}
- Semester / Stage: ${String(semester || "Junior / Senior").slice(0, 50)}
- Completed Coursework & Known Skills: ${effectiveKnownSkills.join(", ")}
- Simulated Future Skills (skills they want to simulate acquiring): ${simulatedSkills.join(", ") || "None"}

Evaluate their readiness comprehensively and return ONLY valid JSON matching this schema:
{
  "targetRole": "${targetRole}",
  "roleSummary": "Short 1-2 sentence description of what this role entails in 2026",
  "percentage": <integer 15-95 based strictly on how well their current coursework matches the target role>,
  "matchedSkills": [
    {
      "name": "<skill name>",
      "category": "core" | "tools" | "concepts" | "domain",
      "importance": "critical" | "recommended",
      "matchedEvidence": "e.g. Covered in [Course Name] or Practical experience"
    }
  ],
  "missingSkills": [
    {
      "name": "<skill name>",
      "category": "core" | "tools" | "concepts" | "domain",
      "importance": "critical" | "recommended" | "optional",
      "estimatedHoursToLearn": <hours e.g. 20>,
      "description": "<why this skill is necessary for the role>"
    }
  ],
  "courseworkAlignment": [
    {
      "courseName": "<university subject/course>",
      "skillsCovered": ["<skill1>", "<skill2>"],
      "relevancePercentage": <integer 60-100>
    }
  ],
  "highImpactElectives": [
    {
      "courseName": "<recommended university elective or certification>",
      "skillsCovered": ["<skill name>"],
      "potentialScoreBoost": <number 10-25>,
      "description": "<brief description of what it covers>"
    }
  ],
  "estimatedTimeToJobMonths": <integer 1-8>
}

Provide realistic, specific skills (frameworks, tooling, architectural concepts) and make sure matchedSkills are strictly grounded in the student's coursework/skills, and missingSkills highlight their genuine gaps.`;

      const aiResponse = await llmCompleteJSON<any>(prompt, "You are a professional university career counselor and tech recruiter. Return ONLY valid JSON.", {
        temperature: 0.2,
        maxTokens: 1800,
      });

      if (aiResponse && typeof aiResponse.percentage === "number" && Array.isArray(aiResponse.matchedSkills)) {
        const basePct = Math.min(100, Math.max(5, Math.round(aiResponse.percentage)));
        
        // Calculate simulated metrics
        const normalizedSim = new Set(simulatedSkills.map((s: string) => s.toLowerCase().trim()));
        const missingList: any[] = aiResponse.missingSkills || [];
        const simCount = missingList.filter((s: any) =>
          normalizedSim.has(String(s.name || "").toLowerCase()) ||
          Array.from(normalizedSim).some(sim => String(s.name || "").toLowerCase().includes(sim))
        ).length;

        const totalSkills = (aiResponse.matchedSkills.length + missingList.length) || 10;
        const simulatedBoost = Math.round((simCount / totalSkills) * 100);
        const simPct = Math.min(100, basePct + simulatedBoost);

        const baseMonths = Number(aiResponse.estimatedTimeToJobMonths) || Math.max(1, Math.ceil(missingList.length * 0.6));
        const simMonths = Math.max(1, Math.ceil(baseMonths * (1 - (simCount / (missingList.length || 1)) * 0.7)));

        simulationResult = {
          targetRole,
          roleSummary: aiResponse.roleSummary || `Target career role: ${targetRole}`,
          percentage: basePct,
          simulatedPercentage: simPct,
          readinessLabel: getReadinessLabel(basePct),
          simulatedReadinessLabel: getReadinessLabel(simPct),
          matchedSkills: aiResponse.matchedSkills,
          missingSkills: missingList,
          simulatedAcquiredSkills: simulatedSkills,
          courseworkAlignment: aiResponse.courseworkAlignment || [],
          highImpactElectives: aiResponse.highImpactElectives || [],
          estimatedTimeToJobMonths: baseMonths,
          simulatedTimeToJobMonths: simMonths,
          knownSkills: effectiveKnownSkills,
        };
      }
    } catch (aiErr) {
      console.warn("[CareerSimulate] LLM generation failed or timed out. Using deterministic taxonomy fallback:", aiErr);
    }

    // 3. Fallback to rich deterministic taxonomy if LLM was unavailable
    if (!simulationResult) {
      simulationResult = calculateLocalReadiness(targetRole, effectiveKnownSkills, simulatedSkills);
    }

    // 4. Persist profile asynchronously
    const requiredSkillNames = [
      ...simulationResult.matchedSkills.map(s => s.name),
      ...simulationResult.missingSkills.map(s => s.name)
    ];
    const missingSkillNames = simulationResult.missingSkills.map(s => s.name);
    const alignedSubjectNames = simulationResult.courseworkAlignment.map(c => c.courseName);

    void saveCareerProfile(auth.userId, {
      targetRole,
      requiredSkills: requiredSkillNames,
      gapSkills: missingSkillNames,
      alignedSubjects: alignedSubjectNames,
      knownSkills: effectiveKnownSkills,
      simulatedSkills,
      readinessScore: simulationResult.percentage
    }).catch(err => {
      console.error("[CareerSimulate] Error saving career profile:", err);
    });

    return NextResponse.json({
      success: true,
      data: simulationResult
    });
  } catch (error) {
    console.error("[CareerSimulate] Unexpected error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Internal simulation error" },
      { status: 500 }
    );
  }
}
