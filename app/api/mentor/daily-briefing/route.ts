import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { assembleIntelligence, generateDailyBriefing } from "@/lib/central-intelligence";
import { GROQ_MODEL } from "@/lib/config";

const CACHE_TTL_MS = 60 * 60 * 1000;

type CachedBriefing = {
  briefing: string;
  generatedAt: number;
};

const briefingCache = new Map<string, CachedBriefing>();

function buildEmbeddingConfig() {
  const groqApiKey = process.env.GROQ_API_KEY;
  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (groqApiKey) {
    return {
      apiKey: groqApiKey,
      baseUrl: "https://api.groq.com/openai/v1",
      model: "text-embedding-3-small",
    };
  }

  return {
    apiKey: openaiApiKey || "",
    baseUrl: process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1",
    model: "text-embedding-3-small",
  };
}

function formatBriefingText(raw: string): string {
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("[DAILY BRIEFING"))
    .filter((line) => !line.startsWith("INSTRUCTION:"));

  const actionable = lines.filter(
    (line) =>
      !line.toLowerCase().startsWith("due reviews") &&
      !line.toLowerCase().startsWith("weak areas") &&
      !line.toLowerCase().startsWith("exam data")
  );

  const header = "Good morning. Here's your focus plan for today:";
  if (actionable.length > 0) {
    return [header, ...actionable].join("\n");
  }

  return [
    header,
    "1. Start with 20 minutes of due spaced-revision topics.",
    "2. Spend 30 minutes on one weak topic with worked examples.",
    "3. End with one short self-test and note mistakes.",
  ].join("\n");
}

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const userId = auth.userId;
  const cached = briefingCache.get(userId);
  if (cached && Date.now() - cached.generatedAt < CACHE_TTL_MS) {
    return NextResponse.json({
      success: true,
      briefing: cached.briefing,
      cached: true,
      generatedAt: cached.generatedAt,
    });
  }

  const embeddingConfig = buildEmbeddingConfig();
  if (!embeddingConfig.apiKey) {
    return NextResponse.json(
      {
        success: true,
        briefing:
          "Good morning. Start with due revision, then focus on one weak topic, and finish with a 5-minute quiz.",
        cached: false,
        generatedAt: Date.now(),
      },
      { status: 200 }
    );
  }

  try {
    const intelligence = await assembleIntelligence(
      "what should I study today",
      userId,
      undefined,
      embeddingConfig
    );

    const briefing = formatBriefingText(generateDailyBriefing(intelligence));
    briefingCache.set(userId, { briefing, generatedAt: Date.now() });

    return NextResponse.json({
      success: true,
      briefing,
      cached: false,
      generatedAt: Date.now(),
      model: process.env.GROQ_MODEL || GROQ_MODEL,
    });
  } catch (error) {
    const fallback =
      "Good morning. Start with due revision, then focus on one weak topic, and finish with a 5-minute quiz.";
    return NextResponse.json({
      success: true,
      briefing: fallback,
      cached: false,
      generatedAt: Date.now(),
      warning: error instanceof Error ? error.message : "briefing generation failed",
    });
  }
}
