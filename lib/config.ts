const DEPRECATED_MODELS = new Set([
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "llama-3.2-90b-vision-preview",
  "qwen/qwen3-32b",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "moonshotai/kimi-k2-instruct",
]);

const envModel = process.env.GROQ_MODEL?.trim();
export const GROQ_MODEL =
  envModel && !DEPRECATED_MODELS.has(envModel)
    ? envModel
    : "qwen/qwen3.8-27b";

export const DEFAULT_USER_ID = "anonymous";// DEPRECATED: Use authenticated userId instead
