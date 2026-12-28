import { reserveFeatureAttempt } from "@/lib/feature-quota";
/**
 * API: /api/copilot/search
 * Runs the full pipeline: web search + LLM knowledge → syllabus → roadmap
 * Now uses LLM knowledge as primary source with web search as supplement.
 */

import { NextRequest, NextResponse } from "next/server";
import { runFullPipeline, saveActiveRoadmap } from "@/lib/copilot-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export const maxDuration = 90; // Allow up to 90s for the full pipeline
export const dynamic = "force-dynamic";

// Simple in-memory rate limiter — max 5 roadmap generations per user per 10 minutes
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSecs: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSecs: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterSecs: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSecs: 0 };
}

function debugLog(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") {
    console.log(...args);
  }
}

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const rateCheck = checkRateLimit(userId);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many roadmap requests. Please wait ${rateCheck.retryAfterSecs} seconds before trying again.`,
        retryAfter: rateCheck.retryAfterSecs,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSecs) },
      }
    );
  }

  try {
    const body = await req.json();
    const query = typeof body?.query === 'string' ? body.query.trim() : '';

    if (!query) {
      return NextResponse.json(
        { error: "Missing 'query' field. Example: 'TOC, Semester 6, your university'" },
        { status: 400 }
      );
    }

    const blocked = await reserveFeatureAttempt(userId, 'roadmaps_generated');
    if (blocked) return blocked;

    debugLog(`[Copilot/Search] Pipeline started for: "${query}"`);
    const startTime = Date.now();

    const { syllabus, roadmap } = await runFullPipeline(query);

    await saveActiveRoadmap(userId, roadmap, syllabus.subject);

    const elapsed = Date.now() - startTime;
    debugLog(
      `[Copilot/Search] Pipeline completed in ${elapsed}ms — ${syllabus.totalTopics} topics across ${syllabus.units.length} units, ${roadmap.totalEstimatedHours}h estimated`
    );

    return NextResponse.json({
      success: true,
      syllabus,
      roadmap,
      meta: {
        query,
        elapsedMs: elapsed,
        totalTopics: syllabus.totalTopics,
        totalUnits: syllabus.units.length,
        totalHours: roadmap.totalEstimatedHours,
      },
    });
  } catch (error: any) {
    console.error("[Copilot/Search] Error:", error);
    let hint: string | undefined;
    if (error.message?.toLowerCase().includes("rate limit")) {
      hint =
        "Groq API quota exceeded — please wait a few minutes or upgrade your plan.";
    } else if (error.message?.includes("API")) {
      hint = "Check that GROQ_API_KEY is set in .env.local";
    } else {
      hint = "Try a more specific query like 'Theory of Computation, Semester 6, your university'";
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Pipeline failed",
        hint,
      },
      { status: 500 }
    );
  }
}
