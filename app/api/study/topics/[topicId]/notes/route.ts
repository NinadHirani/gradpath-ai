import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabaseAdmin } from "@/lib/supabase";
import { llmComplete } from "@/lib/llm-provider";
import { createRateLimiter } from "@/lib/rate-limiter";

const limiter = createRateLimiter({ maxRequests: 10, windowMs: 2 * 60 * 1000 });

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  const rl = limiter.check(auth.userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  const { topicId } = await params;

  // Authorize ownership before the cache or any provider work.
  if (!supabaseAdmin) return NextResponse.json({ error: "Study notes service unavailable" }, { status: 503 });
  const db = supabaseAdmin;
  const { data: topic, error: topicError } = await db.from('study_plan_topics').select('name, plan_id').eq('id', topicId).maybeSingle();
  if (topicError) return NextResponse.json({ error: "Could not verify topic" }, { status: 503 });
  if (!topic) return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  const { data: plan, error: planError } = await db.from('study_plans').select('id').eq('id', topic.plan_id).eq('user_id', auth.userId).maybeSingle();
  if (planError) return NextResponse.json({ error: "Could not verify plan" }, { status: 503 });
  if (!plan) return NextResponse.json({ error: "Topic not found" }, { status: 404 });

  const { data: cached, error: cacheError } = await db.from('study_plan_topic_notes').select('content').eq('topic_id', topicId).maybeSingle();
  if (cacheError) return NextResponse.json({ error: "Could not verify notes cache" }, { status: 503 });
  if (cached) return NextResponse.json({ notes: cached.content });
  const blocked = await reserveFeatureAttempt(auth.userId, 'topic_notes_generated');
  if (blocked) return blocked;

  const prompt = `Generate detailed study notes for the academic topic: "${topic.name}".
Include:
- Concept Summary (3-5 paragraphs)
- Key Learning Points (bullet list)
- Important Formulas or Definitions
- Practical Examples
- Typical Exam Questions for this topic.

Use clear formatting and professional academic tone.`;

  try {
    const notes = await llmComplete(prompt, "You are an expert academic tutor specializing in high-quality study materials.");

    // 3. Cache and return
    await db
      .from('study_plan_topic_notes')
      .insert({ topic_id: topicId, content: notes });

    return NextResponse.json({ notes });
  } catch (error: any) {
    console.error("[Notes] Generation failed:", error);
    return NextResponse.json({ error: "Failed to generate notes" }, { status: 500 });
  }
}
