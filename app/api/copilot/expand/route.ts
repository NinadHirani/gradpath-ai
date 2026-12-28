import { reserveFeatureAttempt } from "@/lib/feature-quota";
/**
 * API: /api/copilot/expand
 * Expands a single topic with deep explanations and real web resources.
 */

import { NextRequest, NextResponse } from "next/server";
import { expandTopic, validateLinks, getCachedExpansion, saveCachedExpansion } from "@/lib/copilot-engine";
import type { RoadmapTopic } from "@/lib/copilot-types";
import { resolveRequestUserId } from "@/lib/request-auth";
import { createRateLimiter } from "@/lib/rate-limiter";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ maxRequests: 10, windowMs: 2 * 60 * 1000 });

function debugLog(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") {
    console.log(...args);
  }
}

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const rl = limiter.check(userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  try {
    const body = await req.json();
    const { topic, subject, university } = body as {
      topic: RoadmapTopic;
      subject: string;
      university: string;
    };

    if (!topic?.id || !topic?.name || !subject) {
      return NextResponse.json(
        { error: "Missing required fields: topic (with id, name), subject" },
        { status: 400 }
      );
    }

    const cached = await getCachedExpansion(userId, topic.id);
    if (cached) {
      debugLog(`[Copilot/Expand] Cache hit for topic: "${topic.name}" (${subject})`);
      return NextResponse.json({ success: true, expansion: cached, meta: { cached: true } });
    }

    const blocked = await reserveFeatureAttempt(userId, 'topic_notes_generated');
    if (blocked) return blocked;

    debugLog(`[Copilot/Expand] Cache miss, expanding topic: "${topic.name}" (${subject})`);
    const startTime = Date.now();

    const expansion = await expandTopic(topic, subject, university || "Unknown");
    await saveCachedExpansion(userId, topic.id, subject, expansion);

    const elapsed = Date.now() - startTime;
    debugLog(
      `[Copilot/Expand] Topic expanded and cached in ${elapsed}ms — ${expansion.articles.length} articles, ${expansion.youtubeResources.length} videos`
    );

    return NextResponse.json({
      success: true,
      expansion,
      meta: {
        topicId: topic.id,
        elapsedMs: elapsed,
        articleCount: expansion.articles.length,
        videoCount: expansion.youtubeResources.length,
        referenceCount: expansion.academicReferences.length,
        cached: false,
      },
    });
  } catch (error: any) {
    console.error("[Copilot/Expand] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Topic expansion failed",
      },
      { status: 500 }
    );
  }
}
