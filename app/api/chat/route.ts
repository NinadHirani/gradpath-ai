import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSession, addMessage, getConversationContext, generateSessionTitle, updateSession, getSessionMessageCount, ChatMode } from "@/lib/chat-history";
import { getUserProfile, updateUserProfile, extractFactsFromMessage, getProfileForPrompt } from "@/lib/user-profile-json";
import { extractWeaknesses, extractStrengths, updateProfileWithSignals } from "@/lib/profile-updater-v2";
import { resolveRequestUserId } from "@/lib/request-auth";
import { DEFAULT_USER_ID, GROQ_MODEL } from "@/lib/config";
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

function debugLog(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") {
    console.log(...args);
  }
}

// Prompt text and assembly are centralized in lib/prompts/chat-system.ts.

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
    userId: typeof userId === "string" ? userId : DEFAULT_USER_ID,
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

export async function POST(request: NextRequest): Promise<NextResponse<ChatResponse | { error: string }>> {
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
    const auth = await resolveRequestUserId(request, { allowAnonymous: true });
    if (!auth.ok) {
      return auth.response as NextResponse<{ error: string }>;
    }
    const userId = auth.userId || DEFAULT_USER_ID;

    // === CREDIT CHECK: enforce daily limits for free tier ===
    let userTier: string = 'free';
    try {
      const creditResult = await canUseFeature(userId, 'chat_messages');
      userTier = creditResult.tier;
      if (!creditResult.allowed) {
        if (creditResult.reason === 'Failed to fetch credits') {
          console.warn(`[Chat] Credit check unavailable for user ${userId}; allowing chat request.`);
        } else {
          debugLog(`[Chat] Credit check BLOCKED for user ${userId}: ${creditResult.reason}`);
          return NextResponse.json(
            {
              error: creditResult.reason || 'Daily chat limit reached. Upgrade to Premium for unlimited access.',
              code: 'CREDIT_EXHAUSTED',
              tier: creditResult.tier,
            },
            { status: 402 }
          );
        }
      }
      debugLog(`[Chat] Credit check OK for user ${userId} (tier: ${userTier})`);
    } catch (creditError) {
      // If credit check fails (e.g. table doesn't exist yet), allow the request
      console.warn('[Chat] Credit check failed, allowing request:', creditError);
    }

    debugLog(`[DEBUG] Request: useRag=${useRag}, message="${message.substring(0, 50)}..."`);

    let currentSessionId = sessionId || undefined;

    // Step 1: Get or create session (do NOT save user message yet — we fetch history first)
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

    // === DEBUG: API Configuration ===
    debugLog("[DEBUG] Selected API Configuration:");
    const usingGroq = Boolean(process.env.GROQ_API_KEY) && config.apiKey === process.env.GROQ_API_KEY;
    debugLog("- Provider:", usingGroq ? "GROQ" : "OpenAI");
    debugLog("- Base URL:", config.baseUrl);
    debugLog("- Chat Model:", config.model);
    debugLog("- Embedding Model:", config.embeddingModel);
    debugLog(
      "- Active provider key:",
      usingGroq
        ? process.env.GROQ_API_KEY
          ? "✓ GROQ_API_KEY set"
          : "❌ GROQ_API_KEY missing"
        : process.env.OPENAI_API_KEY
          ? "✓ OPENAI_API_KEY set"
          : "❌ OPENAI_API_KEY missing"
    );

    // Session-scoped due reviews are persisted in chat_sessions.metadata.
    let sessionDueReviews: SRSItem[] | undefined;
    if (currentSessionId) {
      const dueReviewsState = (sessionMetadata?.dueReviewsState || {}) as {
        dueReviews?: SRSItem[];
        fetchedAt?: number;
      };
      const fetchedAt = typeof dueReviewsState.fetchedAt === "number" ? dueReviewsState.fetchedAt : 0;
      const isFresh = fetchedAt > 0 && Date.now() - fetchedAt < SESSION_DUE_REVIEWS_TTL;

      if (isFresh && Array.isArray(dueReviewsState.dueReviews)) {
        sessionDueReviews = dueReviewsState.dueReviews;
      } else {
        try {
          sessionDueReviews = await getDueReviews(userId);
          await updateSession(currentSessionId, {
            metadata: {
              ...(sessionMetadata || {}),
              dueReviewsState: {
                dueReviews: sessionDueReviews,
                fetchedAt: Date.now(),
              },
            },
          });
        } catch (e) {
          console.error("[Chat] Failed to refresh due reviews in session metadata:", e);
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
      {
        dueReviews: sessionDueReviews,
      }
    );

    debugLog(`[Chat] Intelligence assembled in ${intelligence.assemblyTimeMs}ms`);
    debugLog(`[Chat] intent: ${intelligence.primaryIntent} (${intelligence.intentConfidence.toFixed(2)})`);
    if (intelligence.intentConfidence < 0.5) {
      console.warn(
        `[Intent] Low confidence (${intelligence.intentConfidence.toFixed(2)}) for: "${message}" -> ${intelligence.primaryIntent}`
      );
    }
    debugLog(`[Chat] proactiveInsights: ${intelligence.proactiveInsights.length}`);
    if (intelligence.errors.length > 0) {
      debugLog("[Chat] intelligence warnings:", intelligence.errors);
    }

    let systemPrompt = buildUnifiedSystemPrompt(intelligence, mode);

    if (intelligence.primaryIntent === "daily_guidance") {
      systemPrompt += "\n\n" + generateDailyBriefing(intelligence);
    }

    // Inject user profile into system prompt for context awareness
    const userProfileContext = getProfileForPrompt(userId);
    systemPrompt += "\n\n" + userProfileContext;

    // Step 2: Fetch conversation history BEFORE saving the new user message
    // This prevents the current message from appearing twice
    let conversationHistory: Message[] = [];
    if (currentSessionId) {
      try {
        const historyMessages = await getConversationContext(currentSessionId, MAX_CHAT_HISTORY_MESSAGES);
        conversationHistory = historyMessages
          .filter(msg => msg.role !== 'system') // exclude system messages from history
          .map(msg => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
          }));
      } catch (e) {
        console.error("[Chat] History error:", e);
      }
    }

    // Step 3: NOW save the user message to DB (after fetching history)
    if (currentSessionId) {
      try {
        await addMessage(currentSessionId, "user", message);
      } catch (e) {
        console.error("[Chat] Save user message error:", e);
      }
    }

    const messages: Message[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: message },
    ];

    // === DEBUG: Final Request ===
    debugLog("[DEBUG] === CHAT COMPLETION REQUEST ===");
    debugLog("- System prompt length:", systemPrompt.length);
    debugLog("- Conversation history length:", conversationHistory.length);
    debugLog("- Total messages:", messages.length);
    debugLog("- Has retrieved context:", !!intelligence.documents.retrievedText);

    // ---- LLM call with Groq → OpenRouter fallback ----
    let chatResponse: Response | null = null;
    let usedProvider = "groq";
    const shouldRotateGroqKey = (status: number) => [401, 429].includes(status);
    const shouldFallbackToOpenRouter = (status: number) => [401, 402, 403, 429].includes(status);

    try {
      // 1) Try Groq first (rotate through GROQ_API_KEYS on invalid key/rate-limit before provider fallback)
      const isGroqPrimary = config.baseUrl.includes("api.groq.com");
      if (isGroqPrimary) {
        const groqKeyCount = Math.max(
          1,
          (process.env.GROQ_API_KEYS || "")
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean).length,
        );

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
              temperature: 0.55,
              max_tokens: 2000,
              top_p: 0.85,
              frequency_penalty: 0.3,
              presence_penalty: 0.2,
            }),
          });

          if (chatResponse.ok) break;

          if (shouldRotateGroqKey(chatResponse.status) && attempt < groqKeyCount - 1) {
            groqKeyManager.rotateKey();
            continue;
          }

          break;
        }
      } else {
        chatResponse = await fetch(`${config.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model,
            messages,
            temperature: 0.55,
            max_tokens: 2000,
            top_p: 0.85,
            frequency_penalty: 0.3,
            presence_penalty: 0.2,
          }),
        });
      }

      // 2) If Groq failed due to auth/rate-limit/billing, try OpenRouter free models (supports multiple keys)
      if (chatResponse && !chatResponse.ok && shouldFallbackToOpenRouter(chatResponse.status)) {
        const groqErr = await chatResponse.json().catch(() => ({}));
        console.warn(`[Chat] Groq request failed (${chatResponse.status}): ${groqErr.error?.message || "unknown"}. Trying OpenRouter...`);

        const openrouterKeys = [
          process.env.OPENROUTER_API_KEY,
          process.env.OPENROUTER_API_KEY_SECOND,
        ].filter(Boolean);

        if (openrouterKeys.length) {
          const fallbackModels = (
            process.env.OPENROUTER_MODELS ||
            "meta-llama/llama-3.3-70b-instruct:free,google/gemma-3-27b-it:free,mistralai/mistral-small-3.1-24b-instruct:free,qwen/qwen3-coder:free,nvidia/nemotron-nano-9b-v2:free"
          )
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean)
            .filter((m) => m.toLowerCase().includes(":free"));

          let openRouterSucceeded = false;

          for (const openrouterKey of openrouterKeys) {
            for (const fallbackModel of fallbackModels) {
              try {
                debugLog(`[Chat] Trying OpenRouter model: ${fallbackModel} with provided key`);
                const orResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${openrouterKey}`,
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "AI Academic Chat",
                  },
                  body: JSON.stringify({
                    model: fallbackModel,
                    messages,
                    temperature: 0.55,
                    max_tokens: 2000,
                    top_p: 0.85,
                  }),
                });

                if (orResponse.ok) {
                  chatResponse = orResponse;
                  usedProvider = `openrouter/${fallbackModel}`;
                  openRouterSucceeded = true;
                  debugLog(`[Chat] ✓ OpenRouter success with ${fallbackModel}`);
                  break;
                }

                const status = orResponse.status;
                if ([404, 429, 402, 403].includes(status)) {
                  console.warn(`[Chat] OpenRouter ${fallbackModel} returned ${status}, trying next model or key...`);
                  // If rate-limited/billing, jump to next key instead of hammering the same one
                  if ([429, 402, 403].includes(status)) break;
                  continue;
                }
              } catch (orErr) {
                console.warn(`[Chat] OpenRouter ${fallbackModel} error:`, orErr);
                continue;
              }
            }

            if (openRouterSucceeded) break; // stop trying more keys
          }
        }
      }
    } catch (fetchErr) {
      console.error("[Chat] LLM request error:", fetchErr);
      const msgText = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
      const errorMsg = `[${usedProvider}] LLM request failed: ${msgText}`;
      return NextResponse.json({ error: errorMsg }, { status: 500 });
    }

    if (!chatResponse) {
      return NextResponse.json(
        { error: `[${usedProvider}] No response received from language model provider` },
        { status: 502 }
      );
    }

    if (!chatResponse.ok) {
      const errorData = await chatResponse.json().catch(() => ({}));
      const baseMsg = errorData.error?.message || chatResponse.statusText || "AI request failed";
      const errorMsg = `[${usedProvider}] ${baseMsg} (status ${chatResponse.status})`;
      console.error("❌ [DEBUG] Chat API Error:", errorMsg);
      console.error("- Status:", chatResponse.status, chatResponse.statusText);
      console.error("- Provider:", usedProvider);
      console.error("- Response:", errorData);
      return NextResponse.json({ error: errorMsg }, { status: chatResponse.status });
    }

    debugLog(`[Chat] Response from provider: ${usedProvider}`);

    const responseData = await chatResponse.json();
    let assistantMessage = responseData.choices?.[0]?.message?.content ||
      "I couldn't generate a response. Please try again.";

    assistantMessage = assistantMessage.trim();

    // === DEBUG: Response Results ===
    debugLog("[DEBUG] === FINAL RESULTS ===");
    debugLog("- Assistant message length:", assistantMessage.length);
    debugLog("- Has documents:", intelligence.documents.hasDocuments);
    debugLog("- Sources retrieved:", intelligence.documents.sources.length);
    debugLog("- Total processing time:", Date.now() - startTime, "ms");

    if (currentSessionId) {
      try {
        await addMessage(currentSessionId, "assistant", assistantMessage);
      } catch (e) {
        console.error("[Chat] Save error:", e);
      }
    }

    // === CREDIT DEDUCTION: charge 1 chat credit for free tier after successful response ===
    if (userTier === 'free') {
      try {
        await deductCredit(userId, 'chat_messages');
        debugLog(`[Chat] Deducted 1 chat credit for user ${userId}`);
      } catch (e) {
        console.error('[Chat] Credit deduction error:', e);
      }
    }

    // Auto-update user profile from conversation (enhanced signal extraction)
    try {
      debugLog('[Chat] Processing message for learning signals...');

      // Extract personal facts (name, university, etc.)
      const extractedFacts = extractFactsFromMessage(message);
      debugLog('[Chat] Extracted facts:', extractedFacts);

      // Extract learning signals with confidence scoring
      const weaknessSignals = extractWeaknesses(message);
      const strengthSignals = extractStrengths(message);
      debugLog('[Chat] Weakness signals:', weaknessSignals.map(s => ({ topic: s.topic, confidence: s.confidence })));
      debugLog('[Chat] Strength signals:', strengthSignals.map(s => ({ topic: s.topic, confidence: s.confidence })));

      // Combine all signals
      const allSignals = [...weaknessSignals, ...strengthSignals];

      // Update profile with signals
      let updatedProfile = updateProfileWithSignals(userId, allSignals);
      debugLog('[Chat] Updated weak areas:', updatedProfile.weakAreas);
      debugLog('[Chat] Updated strong areas:', updatedProfile.strongAreas);

      // Also apply personal facts if found
      if (Object.keys(extractedFacts).length > 0) {
        updatedProfile = updateUserProfile(userId, {
          ...updatedProfile,
          ...extractedFacts,
        });
        debugLog('[Chat] Applied personal facts:', extractedFacts);
      }
    } catch (e) {
      console.error("[Chat] Profile update error:", e);
    }

    const totalTime = Date.now() - startTime;

    debugLog("[DEBUG] === RESPONSE SUMMARY ===");
    debugLog("✓ Chat completed successfully");
    debugLog("- Mode:", mode);
    debugLog("- RAG enabled:", useRag);
    debugLog("- Documents available:", intelligence.documents.hasDocuments);
    debugLog("- Context retrieved:", !!intelligence.documents.retrievedText);
    debugLog("- Sources found:", intelligence.documents.sources.length);
    debugLog("- Processing time:", totalTime, "ms");
    debugLog("=====================================");

    return NextResponse.json({
      message: assistantMessage,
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
        proactiveInsights: intelligence.proactiveInsights.map((insight) => ({
          type: insight.type,
          emoji: insight.emoji,
          priority: insight.priority,
        })),
        assemblyTimeMs: intelligence.assemblyTimeMs,
      },
    });

  } catch (error) {
    console.error("❌ [DEBUG] CRITICAL ERROR:", error);
    console.error("- Error type:", error instanceof Error ? error.constructor.name : typeof error);
    console.error("- Error message:", error instanceof Error ? error.message : 'Unknown error');
    console.error("- Error stack:", error instanceof Error ? error.stack : 'No stack trace');

    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
