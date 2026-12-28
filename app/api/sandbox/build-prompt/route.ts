import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { llmComplete } from "@/lib/llm-provider";

// ── Simple in-memory rate limiter (10 req/min per user) ──────────────────────
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymous: false, allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(auth.userId)) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const {
      mode,
      topic,
      difficulty,
      answerFormat,
      sentences,
      bullets,
      hints,
      rubric,
      includeExamples,
      includeReferences,
      followUpCount,
      recapStyle,
      customInstructions,
    } = body;

    if (typeof topic !== "string" || !topic.trim() || topic.length > 500 || (customInstructions !== undefined && (typeof customInstructions !== "string" || customInstructions.length > 2000))) {
      return NextResponse.json(
        { success: false, error: "Topic is required to build a prompt." },
        { status: 400 }
      );
    }

    const modeDescriptions: Record<string, string> = {
      "concept-refresh":  "a concise concept refresh covering key ideas and definitions",
      "formula-drill":    "formula drilling with worked examples and derivations",
      "past-paper":       "past-paper style exam questions with model answers and marking scheme",
      "flashcards":       "flashcard-style Q&A pairs for rapid revision",
      "mistake-fix":      "common student mistakes on this topic and how to fix each one",
      "compare-contrast": "a structured compare-and-contrast explanation with examples",
      "case-study":       "a case study analysis with recommendations",
      "step-by-step":     "a step-by-step solution walkthrough",
    };

    const systemPrompt = `You are an expert academic prompt engineer specializing in exam preparation.
Your job is to write a single, highly optimised prompt that a student will paste into an AI study assistant.
The prompt you write should instruct that AI assistant to produce ${modeDescriptions[mode] || "a detailed explanation"}.
Write ONLY the prompt text itself — no preamble, no explanation, no quotes around it.
The prompt should be specific, pedagogically sound, and rubric-aware.`;

    const userMessage = `Build an exam preparation prompt with these exact requirements:

Topic: ${topic.trim()}
Study mode: ${mode}
Difficulty level: ${difficulty}
Answer format: ${answerFormat}
${customInstructions?.trim() ? `Custom instructions: ${customInstructions.trim()}` : ""}

Constraints the AI assistant must follow:
- Keep the answer to approximately ${sentences} sentences
${bullets ? "- Use bullet points only, no prose paragraphs" : ""}
${hints ? "- Reveal hints first, then the full answer (Socratic reveal style)" : ""}
${rubric ? "- End with a brief rubric-style self-assessment: clarity, correctness, conciseness" : ""}
${includeExamples ? "- Include at least one concrete worked example" : ""}
${includeReferences ? "- Include references or further reading suggestions" : ""}
${recapStyle !== "none" ? `- End with a ${recapStyle === "one-line" ? "one-line recap sentence" : "short summary paragraph"}` : ""}
${followUpCount > 0 ? `- Add ${followUpCount} follow-up question${followUpCount > 1 ? "s" : ""} at the end` : ""}

Write the prompt now:`;

    if (userMessage.length > 5000) return NextResponse.json({ success: false, error: "Prompt settings are too long" }, { status: 400 });
    const blocked = await reserveFeatureAttempt(auth.userId, "topic_notes_generated");
    if (blocked) return blocked;
    const prompt = await llmComplete(userMessage, systemPrompt, {
      temperature: 0.4,
      maxTokens: 400,
    });

    if (!prompt?.trim()) {
      throw new Error("Empty response from LLM");
    }

    return NextResponse.json({ success: true, prompt: prompt.trim() });
  } catch (error: any) {
    console.error("[sandbox/build-prompt]", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to build prompt" },
      { status: 500 }
    );
  }
}
