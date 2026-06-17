import { groqKeyManager } from "./groq-key-manager";
import { GROQ_MODEL } from "./config";

const LLM_TIMEOUT = 90000;

export interface LLMOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

/**
 * LLM Provider - Handles Groq (primary) with multiple keys and OpenAI (fallback)
 */
export async function llmComplete(
  prompt: string,
  systemPrompt: string = "You are a helpful academic assistant.",
  options: LLMOptions = {}
): Promise<string> {
  const { temperature = 0.1, maxTokens = 4000, jsonMode = false } = options;

  // 1. Try Groq with key rotation
  const maxKeyRetries = groqKeyManager.keyCount;
  let keyAttempt = 0;

  while (keyAttempt < maxKeyRetries) {
    const groqKey = groqKeyManager.getCurrentKey();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT);

    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt },
          ],
          temperature,
          max_tokens: maxTokens,
          ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content || "";
      }

      if (res.status === 429 || res.status === 402 || res.status === 403) {
        console.warn(`[LLM] Groq key ${keyAttempt + 1} rate limited, rotating...`);
        groqKeyManager.rotateKey();
        keyAttempt++;
        continue;
      }

      const err = await res.json().catch(() => ({}));
      throw new Error(`Groq API error ${res.status}: ${err.error?.message || res.statusText}`);
    } catch (e: any) {
      clearTimeout(timeout);
      if (e.name === "AbortError") {
        console.warn(`[LLM] Groq timed out, trying next key...`);
        groqKeyManager.rotateKey();
        keyAttempt++;
        continue;
      }
      throw e;
    }
  }

  // 2. Try OpenAI fallback
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey) {
    throw new Error("Groq failed and OPENAI_API_KEY is not set");
  }

  console.log("[LLM] Falling back to OpenAI...");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
        temperature,
        max_tokens: maxTokens,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`OpenAI API error ${res.status}: ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || "";
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Call LLM and parse JSON output
 */
export async function llmCompleteJSON<T>(
  prompt: string,
  systemPrompt: string = "You are a helpful academic assistant. Respond ONLY with valid JSON.",
  options: LLMOptions = {}
): Promise<T> {
  const content = await llmComplete(prompt, systemPrompt, { ...options, jsonMode: true });
  try {
    // Remove markdown fences if present
    const cleaned = content
      .replace(/^```json?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch (e) {
    console.error("[LLM] Failed to parse JSON response:", content);
    throw new Error("LLM response was not valid JSON");
  }
}
