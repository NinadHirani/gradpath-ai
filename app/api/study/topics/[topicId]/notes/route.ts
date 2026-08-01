import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabase } from "@/lib/supabase";
import { llmComplete } from "@/lib/llm-provider";
import { createRateLimiter } from "@/lib/rate-limiter";

const limiter = createRateLimiter({ maxRequests: 10, windowMs: 2 * 60 * 1000 });

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;

  const rl = limiter.check(auth.userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  const { topicId } = await params;

  // 1. Check cache
  const { data: cached } = await supabase
    .from('study_plan_topic_notes')
    .select('*')
    .eq('topic_id', topicId)
    .maybeSingle();

  if (cached) {
    return NextResponse.json({ notes: cached.content });
  }

  // 2. Generate notes
  const { data: topic } = await supabase
    .from('study_plan_topics')
    .select('name')
    .eq('id', topicId)
    .single();

  if (!topic) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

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
    await supabase
      .from('study_plan_topic_notes')
      .insert({ topic_id: topicId, content: notes });

    return NextResponse.json({ notes });
  } catch (error: any) {
    console.error("[Notes] Generation failed:", error);
    return NextResponse.json({ error: "Failed to generate notes" }, { status: 500 });
  }
}
