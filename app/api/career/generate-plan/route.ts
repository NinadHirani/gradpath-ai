import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { createRateLimiter } from "@/lib/rate-limiter";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { llmCompleteJSON } from "@/lib/llm-provider";

export const dynamic = 'force-dynamic';

const limiter = createRateLimiter({ maxRequests: 15, windowMs: 60 * 1000 });

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  const rl = limiter.check(auth.userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment.", retryAfter: rl.retryAfterSecs },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  try {
    const body = await req.json();
    const targetRole = typeof body?.targetRole === "string" ? body.targetRole.trim().slice(0, 200) : "Software Engineer";
    const missingSkills: string[] = Array.isArray(body?.missingSkills)
      ? body.missingSkills.filter((s: unknown): s is string => typeof s === "string").slice(0, 50).map((s: string) => s.slice(0, 150))
      : [];
    const matchedSkills: string[] = Array.isArray(body?.matchedSkills)
      ? body.matchedSkills.filter((s: unknown): s is string => typeof s === "string").slice(0, 50).map((s: string) => s.slice(0, 150))
      : [];
    const exportToStudyPath = Boolean(body?.exportToStudyPath);

    const blocked = await reserveFeatureAttempt(auth.userId, "study_plans_generated");
    if (blocked) return blocked;

    let planData: any = null;

    // 1. Try generating with AI
    try {
      const prompt = `You are a Principal Engineering Career Mentor.
Create an actionable, step-by-step career bridging roadmap for a university student targeting the role: "${targetRole}".

THEIR CURRENT STRENGTHS (Already mastered):
${matchedSkills.join(", ") || "General Computer Science coursework"}

SKILL GAPS THEY MUST BRIDGE:
${missingSkills.join(", ") || "Core industry tooling and systems"}

Generate an intensive, structured bridging plan in valid JSON matching this schema:
{
  "targetRole": "${targetRole}",
  "overview": "A concise 2-sentence strategy on how the student can bridge these specific gaps rapidly.",
  "estimatedTotalWeeks": <integer between 4 and 10>,
  "weeklyCommitmentHours": <integer between 8 and 15>,
  "milestones": [
    {
      "phase": "Weeks 1-2",
      "title": "<Milestone theme>",
      "durationWeeks": 2,
      "focusSkills": ["<skill1>", "<skill2>"],
      "topics": ["<practical topic 1>", "<practical topic 2>"],
      "deliverables": ["<tangible deliverable or mini-project>"]
    }
  ],
  "portfolioProjects": [
    {
      "title": "<Catchy Project Title>",
      "tagline": "<1 line pitch>",
      "skillsDemonstrated": ["<skill1>", "<skill2>"],
      "description": "<2 sentences explaining what the project builds and why recruiters love it>",
      "keyFeatures": ["<feature 1>", "<feature 2>", "<feature 3>"],
      "difficulty": "Intermediate"
    }
  ],
  "highYieldResources": [
    {
      "title": "<Resource or Documentation Title>",
      "type": "doc" | "course" | "practice"
    }
  ]
}

Make milestones sequential and realistic. Projects must be impressive, production-grade portfolio items that prove mastery of the missing skills.`;

      const aiResult = await llmCompleteJSON<any>(prompt, "You are an elite technical mentor. Return ONLY valid JSON.", {
        temperature: 0.3,
        maxTokens: 2000,
      });

      if (aiResult && Array.isArray(aiResult.milestones) && Array.isArray(aiResult.portfolioProjects)) {
        planData = aiResult;
      }
    } catch (aiErr) {
      console.warn("[CareerGeneratePlan] AI generation failed, using deterministic fallback:", aiErr);
    }

    // 2. Programmatic fallback if AI failed
    if (!planData) {
      const totalWeeks = Math.max(4, Math.min(10, Math.ceil((missingSkills.length || 3) * 1.5)));
      const halfWeeks = Math.ceil(totalWeeks / 2);

      const firstHalfGaps = missingSkills.slice(0, Math.ceil(missingSkills.length / 2));
      const secondHalfGaps = missingSkills.slice(Math.ceil(missingSkills.length / 2));

      planData = {
        targetRole,
        overview: `Accelerated bridging plan tailored for ${targetRole}. Focuses on closing high-priority skill gaps through deep hands-on implementation and portfolio verification.`,
        estimatedTotalWeeks: totalWeeks,
        weeklyCommitmentHours: 10,
        milestones: [
          {
            phase: `Weeks 1-${halfWeeks}`,
            title: "Core Foundations & Tooling Mastery",
            durationWeeks: halfWeeks,
            focusSkills: firstHalfGaps.length > 0 ? firstHalfGaps : ["Core Architecture", "Modern Frameworks"],
            topics: [
              `Deep dive into ${firstHalfGaps.slice(0, 2).join(" & ") || "system design"}`,
              "Setting up enterprise development environment, linting & CI/CD",
              "Production test suites and containerized deployment"
            ],
            deliverables: [
              "Production-ready GitHub repository with automated workflow",
              "Benchmark report and unit test coverage > 85%"
            ]
          },
          {
            phase: `Weeks ${halfWeeks + 1}-${totalWeeks}`,
            title: "Advanced Integration & Portfolio Capstone",
            durationWeeks: totalWeeks - halfWeeks,
            focusSkills: secondHalfGaps.length > 0 ? secondHalfGaps : ["Cloud Deployment", "Production Monitoring"],
            topics: [
              `Building end-to-end features with ${secondHalfGaps.slice(0, 2).join(" & ") || "cloud services"}`,
              "Observability, API rate limiting and security audits",
              "Live public deployment with custom domain and documentation"
            ],
            deliverables: [
              `Complete ${targetRole} Capstone Project hosted live`,
              "Interactive demo video and technical architecture diagram"
            ]
          }
        ],
        portfolioProjects: [
          {
            title: `${targetRole} Production Showcase`,
            tagline: "Full-scale cloud application demonstrating architectural best practices",
            skillsDemonstrated: missingSkills.slice(0, 3),
            description: `A production-grade application engineered specifically to prove mastery of ${missingSkills.slice(0, 2).join(" and ")}. Includes authentication, database sharding, and live deployment.`,
            keyFeatures: [
              "Zero-downtime deployment pipeline with automated regression tests",
              "Real-time event processing with distributed caching",
              "Comprehensive API documentation and developer sandbox"
            ],
            difficulty: "Intermediate"
          }
        ],
        highYieldResources: [
          { title: "Official Documentation & Deep-Dive Guides", type: "doc" },
          { title: "Architectural RFCs and Reference Implementations", type: "practice" },
          { title: "Production System Case Studies", type: "course" }
        ]
      };
    }

    // 3. Optional Export directly to Study Path
    let createdStudyPlanId: string | null = null;
    if (exportToStudyPath) {
      const dbClient = supabaseAdmin || supabase;
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + (planData.estimatedTotalWeeks * 7));

      try {
        const { data: plan, error: planErr } = await dbClient
          .from("study_plans")
          .insert({
            user_id: auth.userId,
            exam_name: `Career Bridge: ${targetRole}`,
            exam_date: targetDate.toISOString().split("T")[0],
            target_grade: "Job-Ready",
            daily_study_hours: 2,
            status: "active"
          })
          .select()
          .single();

        if (!planErr && plan?.id) {
          createdStudyPlanId = plan.id;

          // Insert topics from milestones
          const topicsToInsert: any[] = [];
          planData.milestones.forEach((m: any, mIdx: number) => {
            (m.topics || []).forEach((topicName: string, tIdx: number) => {
              topicsToInsert.push({
                plan_id: plan.id,
                name: topicName,
                unit: m.title || `Phase ${mIdx + 1}`,
                subtopics: m.focusSkills || [],
                order_index: (mIdx * 10) + tIdx,
                difficulty_score: 0.6,
                priority_score: 0.8,
                status: "pending"
              });
            });
          });

          if (topicsToInsert.length > 0) {
            const { data: insertedTopics } = await dbClient
              .from("study_plan_topics")
              .insert(topicsToInsert)
              .select();

            // Insert initial learn tasks for the first milestone
            if (insertedTopics && insertedTopics.length > 0) {
              const tasksToInsert = insertedTopics.slice(0, 5).map((t: any, idx: number) => {
                const taskDate = new Date();
                taskDate.setDate(taskDate.getDate() + idx);
                return {
                  plan_id: plan.id,
                  topic_id: t.id,
                  task_type: "learn",
                  scheduled_date: taskDate.toISOString().split("T")[0],
                  duration_minutes: 60,
                  status: "pending"
                };
              });

              await dbClient.from("study_plan_tasks").insert(tasksToInsert);
            }
          }
        }
      } catch (exportErr) {
        console.error("[CareerGeneratePlan] Error exporting to study path:", exportErr);
      }
    }

    return NextResponse.json({
      success: true,
      plan: {
        ...planData,
        studyPlanId: createdStudyPlanId
      }
    });
  } catch (error) {
    console.error("[CareerGeneratePlan] Error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to generate plan" },
      { status: 500 }
    );
  }
}
