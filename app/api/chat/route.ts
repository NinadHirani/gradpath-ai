import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSession, addMessage, getConversationContext, generateSessionTitle, updateSession, getSessionMessageCount, ChatMode } from "@/lib/chat-history";
import { getProfileForPrompt } from "@/lib/user-profile-json";
import { resolveRequestUserId } from "@/lib/request-auth";
import { GROQ_MODEL } from "@/lib/config";
import {
  assembleIntelligence,
  buildUnifiedSystemPrompt,
  generateDailyBriefing,
} from "@/lib/central-intelligence";
import { groqKeyManager } from "@/lib/groq-key-manager";
import { getDueReviews, type SRSItem } from "@/lib/srs-engine";
import { canUseFeature } from "@/lib/subscription-system";
import { deductCredit } from "@/lib/credits-system";

interface ChatRequestBody {
  message: string;
  mode: "study" | "deepExplore" | "tutor" | "review";
  useRag?: boolean;
  userId?: string;
  sessionId?: string;
}

interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatResponse {
  message: string;
  mode: string;
  hasDocuments: boolean;
  retrieval?: {
    retrieved: boolean;
    sourceCount: number;
    sources: Array<{ documentName: string; chunkIndex: number; score: number }>;
  };
  academicContext?: ReturnType<typeof import("@/lib/context-engine").parseAcademicContext>;
  sessionId?: string;
  intelligence?: {
    primaryIntent: string;
    proactiveInsights: Array<{ type: string; emoji: string; priority: string }>;
    assemblyTimeMs: number;
  };
  error?: string;
}

const MAX_CHAT_HISTORY_MESSAGES = 30;
const MAX_MESSAGE_LENGTH = 5000;
const SESSION_DUE_REVIEWS_TTL = 2 * 60 * 60 * 1000;

// Rate limiting: 30 messages per 60 seconds per user
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSecs: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSecs: 0 };
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    const retryAfterSecs = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSecs };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSecs: 0 };
}

function debugLog(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") {
    console.log(...args);
  }
}

function validateRequest(body: unknown): ChatRequestBody | null {
  if (!body || typeof body !== "object") return null;

  const { message, mode, useRag, userId, sessionId } = body as Record<string, unknown>;

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return null;
  }

  if (message.trim().length > MAX_MESSAGE_LENGTH) {
    return null;
  }

  const validModes = ["study", "deepExplore", "tutor", "review"];
  const resolvedMode = validModes.includes(mode as string)
    ? mode as "study" | "deepExplore" | "tutor" | "review"
    : "study";

  return {
    message: message.trim(),
    mode: resolvedMode,
    useRag: useRag === undefined ? true : Boolean(useRag),
    userId: typeof userId === "string" ? userId : undefined,
    sessionId: typeof sessionId === "string" ? sessionId : undefined,
  };
}

function getConfig() {
  const groqApiKey = process.env.GROQ_API_KEY;
  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (groqApiKey) {
    return {
      apiKey: groqApiKey,
      baseUrl: "https://api.groq.com/openai/v1",
      model: GROQ_MODEL,
      embeddingModel: "text-embedding-3-small",
      embeddingApiKey: groqApiKey,
      embeddingBaseUrl: "https://api.groq.com/openai/v1",
    };
  }

  return {
    apiKey: openaiApiKey,
    baseUrl: process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1",
    model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    embeddingModel: "text-embedding-3-small",
    embeddingApiKey: openaiApiKey,
    embeddingBaseUrl: process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1",
  };
}

export async function POST(request: NextRequest): Promise<Response> {
  const startTime = Date.now();

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const validatedBody = validateRequest(body);
    if (!validatedBody) {
      return NextResponse.json({ error: "Message required and must be a string" }, { status: 400 });
    }

    const { message, mode, useRag, sessionId } = validatedBody;
    const auth = await resolveRequestUserId(request, { allowAnonymous: false });
    if (!auth.ok) {
      return auth.response;
    }
    const userId = auth.userId;

    const rateCheck = checkRateLimit(userId);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Please wait ${rateCheck.retryAfterSecs} seconds.` },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfterSecs) } }
      );
    }

    // === CREDIT CHECK ===
    let userTier: string = 'free';
    try {
      const creditResult = await canUseFeature(userId, 'chat_messages');
      userTier = creditResult.tier;
      if (!creditResult.allowed) {
        if (creditResult.reason !== 'Failed to fetch credits') {
          return NextResponse.json(
            {
              error: creditResult.reason || 'Daily chat limit reached.',
              code: 'CREDIT_EXHAUSTED',
              tier: creditResult.tier,
            },
            { status: 402 }
          );
        }
      }
    } catch (creditError) {
      console.warn('[Chat] Credit check failed:', creditError);
    }

    let currentSessionId = sessionId || undefined;

    // Step 1: Session Management
    let sessionMetadata: Record<string, unknown> | undefined;
    try {
      const session = await getOrCreateSession(userId, currentSessionId, mode as ChatMode);
      currentSessionId = session.id;
      sessionMetadata = session.metadata;

      const messageCount = await getSessionMessageCount(session.id);
      if (messageCount <= 0) {
        const title = await generateSessionTitle(message);
        await updateSession(session.id, { title, mode: mode as ChatMode });
      }
    } catch (e) {
      console.error("[Chat] Session error:", e);
    }

    const config = getConfig();
    if (!config.apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    // Spaced Repetition Logic
    let sessionDueReviews: SRSItem[] | undefined;
    if (currentSessionId) {
      const dueReviewsState = (sessionMetadata?.dueReviewsState || {}) as any;
      const isFresh = (dueReviewsState.fetchedAt || 0) > 0 && Date.now() - dueReviewsState.fetchedAt < SESSION_DUE_REVIEWS_TTL;

      if (isFresh && Array.isArray(dueReviewsState.dueReviews)) {
        sessionDueReviews = dueReviewsState.dueReviews;
      } else {
        try {
          sessionDueReviews = await getDueReviews(userId);
          await updateSession(currentSessionId, {
            metadata: {
              ...(sessionMetadata || {}),
              dueReviewsState: { dueReviews: sessionDueReviews, fetchedAt: Date.now() },
            },
          });
        } catch (e) {
          console.error("[Chat] Failed to refresh due reviews:", e);
        }
      }
    }

    const intelligence = await assembleIntelligence(
      message,
      userId,
      currentSessionId,
      {
        apiKey: config.embeddingApiKey || config.apiKey,
        baseUrl: config.embeddingBaseUrl,
        model: config.embeddingModel,
      },
      { dueReviews: sessionDueReviews }
    );

    let systemPrompt = buildUnifiedSystemPrompt(intelligence, mode);
    if (intelligence.primaryIntent === "daily_guidance") {
      systemPrompt += "\n\n" + generateDailyBriefing(intelligence);
    }
    systemPrompt += "\n\n" + getProfileForPrompt(userId);

    // History
    let conversationHistory: Message[] = [];
    if (currentSessionId) {
      const historyMessages = await getConversationContext(currentSessionId, MAX_CHAT_HISTORY_MESSAGES);
      conversationHistory = historyMessages
        .filter(msg => msg.role !== 'system')
        .map(msg => ({ role: msg.role as any, content: msg.content }));
      
      await addMessage(currentSessionId, "user", message);
    }

    const messages: Message[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: message },
    ];

    // ---- LLM call ----
    let chatResponse: Response | null = null;
    let usedProvider = "groq";
    const shouldRotateGroqKey = (status: number) => [401, 429].includes(status);

    // Dynamic max_tokens based on mode & document context
    let maxTokens = 2048;
    if (mode === "deepExplore") maxTokens = 4096;
    else if (mode === "review") maxTokens = 1536;
    if (intelligence.documents.hasDocuments) maxTokens += 1024;

    try {
      if (config.baseUrl.includes("api.groq.com")) {
        const groqKeyCount = groqKeyManager.keyCount || 1;
        for (let attempt = 0; attempt < groqKeyCount; attempt++) {
          const currentGroqKey = groqKeyManager.getCurrentKey();
          chatResponse = await fetch(`${config.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${currentGroqKey}`,
            },
            body: JSON.stringify({
              model: config.model,
              messages,
              temperature: 0.7,
              max_tokens: maxTokens,
              stream: true,
            }),
          });
          if (chatResponse.ok) break;
          if (shouldRotateGroqKey(chatResponse.status) && attempt < groqKeyCount - 1) {
            groqKeyManager.rotateKey();
            continue;
          }
          break;
        }
      }

      if (!chatResponse || !chatResponse.ok) {
        usedProvider = "openrouter";
        chatResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          },
          body: JSON.stringify({
            model: "meta-llama/llama-3.1-70b-instruct",
            messages,
            max_tokens: maxTokens,
            stream: true,
          }),
        });
      }
    } catch (error) {
      console.error("[Chat] Fetch error:", error);
    }

    if (!chatResponse || !chatResponse.ok) {
      return NextResponse.json({ error: "AI provider error" }, { status: chatResponse?.status || 500 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        // Send metadata first
        const metadata = {
          type: "metadata",
          mode,
          hasDocuments: intelligence.documents.hasDocuments,
          retrieval: {
            retrieved: intelligence.documents.sources.length > 0,
            sourceCount: intelligence.documents.sources.length,
            sources: intelligence.documents.sources,
          },
          academicContext: intelligence.academicContext,
          sessionId: currentSessionId,
          intelligence: {
            primaryIntent: intelligence.primaryIntent,
            proactiveInsights: intelligence.proactiveInsights.map(i => ({ type: i.type, emoji: i.emoji, priority: i.priority })),
            assemblyTimeMs: intelligence.assemblyTimeMs,
          },
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(metadata)}\n\n`));

        let fullContent = "";
        const reader = chatResponse!.body?.getReader();
        if (!reader) { controller.close(); return; }

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            const lines = chunk.split("\n");
            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6).trim();
                if (data === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content || "";
                  if (content) {
                    fullContent += content;
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "content", content })}\n\n`));
                  }
                } catch {}
              }
            }
          }
        } catch (streamError) {
          console.error("[Chat] Stream reading error:", streamError);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "error", error: "AI stream interrupted. Partial response saved." })}\n\n`)
          );
        } finally {
          reader.releaseLock();
        }

        // Side effects
        const assistantMessage = fullContent.trim();
        if (currentSessionId && assistantMessage) {
          await addMessage(currentSessionId, "assistant", assistantMessage);
        }
        if (userTier === 'free') {
          await deductCredit(userId, 'chat_messages').catch(() => {});
        }
        try {
          const { extractAndUpdateProfile } = await import("@/lib/profile-updater-v2");
          await extractAndUpdateProfile(userId, messages, assistantMessage);
        } catch {}

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    console.error("❌ Chat API error:", error);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
