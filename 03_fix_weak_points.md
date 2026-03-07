# 🔧 Fixing the Weak Points — Implementation Steps

---

## Fix 1 — Stop Fetching Everything on Every Message

**Problem:** 7 Supabase calls on every single message = 300-800ms added latency.

### Step 1a — Create `lib/intelligence-cache.ts`
```ts
// Simple in-memory cache with TTL
// Key: userId + cacheKey
// Value: { data, expiresAt }

const cache = new Map<string, { data: unknown; expiresAt: number }>();

export function getCached<T>(userId: string, key: string): T | null {
  const entry = cache.get(`${userId}:${key}`);
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.data as T;
}

export function setCached(userId: string, key: string, data: unknown, ttlMs: number): void {
  cache.set(`${userId}:${key}`, { data, expiresAt: Date.now() + ttlMs });
}

export function invalidateCache(userId: string, key?: string): void {
  if (key) {
    cache.delete(`${userId}:${key}`);
  } else {
    // Clear all keys for this user
    for (const k of cache.keys()) {
      if (k.startsWith(`${userId}:`)) cache.delete(k);
    }
  }
}
```

### Step 1b — Wrap slow fetches in cache inside `central-intelligence.ts`
```ts
// TTLs to use:
// studentProfile  → 5 minutes  (changes rarely)
// weakAreas       → 5 minutes  (same)
// strongAreas     → 5 minutes  (same)
// learningStats   → 5 minutes  (same)
// jsonProfile     → 10 minutes (file-based, very stable)
// dueReviews      → 1 minute   (can change if user completes a review)
// activeRoadmap   → 10 minutes (set and forget)
// careerProfile   → 10 minutes (set and forget)
// dashboardInsights → 5 minutes

// RAG is NOT cached — always fresh (depends on the specific query)
// PYQ is NOT cached — only runs on exam-related queries anyway

// Pattern for each fetch:
const weakAreas = getCached<string[]>(userId, "weakAreas")
  ?? await getWeakAreas(userId).then(data => {
    setCached(userId, "weakAreas", data, 5 * 60 * 1000);
    return data;
  });
```

### Step 1c — Fetch SRS reviews once per session, not per message
```ts
// In app/api/chat/route.ts, when a new session starts:
// Fetch dueReviews and store in session metadata
// Pull from session metadata on subsequent messages in the same session

// In getOrCreateSession() response, add:
// session.metadata = { dueReviews: await getDueReviews(userId) }

// In central-intelligence.ts, accept optional pre-fetched session data:
export async function assembleIntelligence(
  message: string,
  userId: string,
  sessionId: string | undefined,
  embeddingConfig: { ... },
  sessionCache?: { dueReviews?: SRSItem[] }  // ← add this
)
// Use sessionCache.dueReviews if provided, skip the DB call
```

---

## Fix 2 — Better Intent Classification

**Problem:** Keyword scoring misfires on messy real messages. "prepare a sandwich" scores as exam_prep.

### Step 2a — Add a negative signal filter
```ts
// Before returning an intent, check for negative signals that disqualify it

const NEGATIVE_SIGNALS: Partial<Record<IntentType, string[]>> = {
  exam_prep: [
    "sandwich", "food", "cook", "movie", "game", "music",
    "weather", "gym", "sleep", "dream",
  ],
  generate_roadmap: [
    "road trip", "travel", "directions", "map", "navigate",
  ],
};

// In classifyIntent(), after scoring:
for (const [intent, negatives] of Object.entries(NEGATIVE_SIGNALS)) {
  if (negatives.some(n => lowerMsg.includes(n))) {
    scores[intent as IntentType] *= 0.1; // heavily penalise
  }
}
```

### Step 2b — Add context boosting
```ts
// Boost intent scores based on surrounding context, not just the message

// If message mentions a subject name (DBMS, CN, OS) → boost exam_prep by 0.3
// If message ends with "?" → boost explain_concept by 0.2
// If message has words like "bro", "man", "lol", "wtf" → boost casual_conversation
// If message contains a number (like "sem 5", "unit 3") → boost exam_prep / generate_roadmap
// If message is all caps → user is stressed, boost exam_prep

// Example:
if (/\b(dbms|os|cn|java|python|dsa|networks|circuits)\b/i.test(message)) {
  scores.exam_prep += 0.3;
  scores.explain_concept += 0.2;
}
if (message.endsWith("?")) scores.explain_concept += 0.2;
if (/\b(bro|man|lol|ngl|tbh|wtf|idk)\b/i.test(lowerMsg)) scores.casual_conversation += 0.5;
if (message === message.toUpperCase() && message.length > 10) scores.exam_prep += 0.4;
```

### Step 2c — Add a minimum confidence threshold
```ts
// If intentConfidence < 0.35, fall back to explain_concept
// Don't try to be clever with low-confidence classification

if (confidence < 0.35) {
  return { intent: "explain_concept", confidence: 0.35 };
}
```

### Step 2d — Log misclassifications for manual review
```ts
// In app/api/chat/route.ts, after assembleIntelligence():
if (intelligence.intentConfidence < 0.5) {
  console.warn(`[Intent] Low confidence (${intelligence.intentConfidence.toFixed(2)}) for: "${message}" → ${intelligence.primaryIntent}`);
}
// Review these logs weekly and add missing keywords/signals
```

---

## Fix 3 — Stop Repeating Insights Every Message

**Problem:** "You have 5 reviews due" gets injected into every response in a session. Users tune it out in 10 minutes.

### Step 3a — Add a session-level insight tracker
```ts
// In lib/intelligence-cache.ts, add:
export function hasInsightBeenShown(
  userId: string,
  sessionId: string,
  insightType: string
): boolean {
  return getCached<boolean>(userId, `insight:${sessionId}:${insightType}`) === true;
}

export function markInsightShown(
  userId: string,
  sessionId: string,
  insightType: string
): void {
  // TTL = session length (2 hours)
  setCached(userId, `insight:${sessionId}:${insightType}`, true, 2 * 60 * 60 * 1000);
}
```

### Step 3b — Filter insights in `generateProactiveInsights()`
```ts
// Add sessionId parameter to generateProactiveInsights()
// Before pushing any insight, check if it was already shown:

function generateProactiveInsights(
  message: string,
  student: StudentContext,
  reviews: ReviewContext,
  exam: ExamContext,
  intent: IntentType,
  userId: string,      // ← add
  sessionId: string,   // ← add
): ProactiveInsight[] {
  const insights: ProactiveInsight[] = [];

  // SRS due reviews
  if (
    reviews.dueCount > 0 &&
    intent !== "daily_guidance" &&
    !hasInsightBeenShown(userId, sessionId, "srs_due")  // ← check
  ) {
    insights.push({ type: "srs_due", ... });
    markInsightShown(userId, sessionId, "srs_due");      // ← mark
  }

  // Apply same pattern to all other insight types
  // high_exam_priority, weakness_detected, repeated_topic
}
```

### Step 3c — Limit total insights per message
```ts
// At the end of generateProactiveInsights():
// Never return more than 2 insights in a single response
// Prioritise by priority field: "high" first, then "medium", then "low"

return insights
  .sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.priority] - order[b.priority];
  })
  .slice(0, 2);
```

---

## Fix 4 — Keep the System Prompt Lean

**Problem:** Uncapped system prompt grows to 5000+ tokens. Expensive, slow, and the LLM ignores parts of it.

### Step 4a — Cap each section
```ts
// In buildUnifiedSystemPrompt(), add length caps:

// PYQ strategy → truncate to first 500 chars if longer
const examText = exam.strategy
  ? exam.strategy.slice(0, 500) + (exam.strategy.length > 500 ? "..." : "")
  : null;

// Document RAG → cap at 1500 chars (most important chunks are first)
const docText = documents.retrievedText
  ? documents.retrievedText.slice(0, 1500)
  : null;

// Weak areas → max 5 items
const weakList = student.weakAreas.slice(0, 5).join(", ");

// Strong areas → max 3 items (less critical to mention)
const strongList = student.strongAreas.slice(0, 3).join(", ");

// Proactive insights → already capped at 2 (Fix 3)
// Due topics list → max 5 topics
const dueList = reviews.dueTopics.slice(0, 5).join(", ");
```

### Step 4b — Make sections conditional on relevance
```ts
// Don't inject ALL sections every time — only what's relevant

// ALWAYS inject: core identity, mode instructions, response rules
// ONLY if data exists: student profile, today's context, document context
// ONLY if exam-related query: exam intelligence section
// ONLY if daily_guidance intent: daily briefing section
// ONLY if careerProfile exists AND subject aligns: career section

// Add a helper:
function isRelevantToQuery(section: string, intelligence: IntelligencePackage): boolean {
  switch (section) {
    case "exam":
      return intelligence.exam.hasData && intelligence.intentConfidence > 0.4;
    case "career":
      return !!intelligence.careerProfile &&
        intelligence.careerProfile.alignedSubjects.some(s =>
          intelligence.message.toLowerCase().includes(s.toLowerCase())
        );
    case "documents":
      return !!intelligence.documents.retrievedText;
    default:
      return true;
  }
}
```

### Step 4c — Target token budget
```ts
// Aim for system prompt under 2000 tokens total
// Rough character-to-token ratio: ~4 chars per token
// So target: under 8000 characters total

// Add a check at the end of buildUnifiedSystemPrompt():
const MAX_CHARS = 8000;
if (prompt.length > MAX_CHARS) {
  console.warn(`[Prompt] System prompt too long: ${prompt.length} chars. Trimming.`);
  // Trim the document context section first (it's the biggest variable)
}
```

---

## Fix 5 — Dashboard Store Needs Supabase, Not Memory

**Problem:** In-memory store doesn't survive server restarts. JSON file doesn't work on Vercel.

### Step 5a — Add Supabase table
```sql
-- Run in Supabase SQL editor:
CREATE TABLE user_insights (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL UNIQUE,
  learning_velocity text,           -- 'up', 'down', 'stable'
  retention_score integer,          -- 0-100
  most_studied_subject text,
  weakest_subject text,
  target_role text,                 -- from career page
  aligned_subjects text[],          -- from career page
  gap_skills text[],                -- from career page
  active_roadmap_subject text,      -- from copilot page
  active_roadmap_unit integer,
  active_roadmap_total_units integer,
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX ON user_insights (user_id);
```

### Step 5b — Replace `lib/dashboard-store.ts` with Supabase calls
```ts
import { supabase } from "./supabase";

export async function saveUserInsights(
  userId: string,
  insights: Partial<UserInsights>
): Promise<void> {
  await supabase.from("user_insights").upsert({
    user_id: userId,
    ...insights,
    updated_at: new Date().toISOString(),
  });
  // Also invalidate the cache so next message gets fresh data
  invalidateCache(userId, "userInsights");
}

export async function getUserInsights(userId: string): Promise<UserInsights | null> {
  const cached = getCached<UserInsights>(userId, "userInsights");
  if (cached) return cached;

  const { data } = await supabase
    .from("user_insights")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (data) setCached(userId, "userInsights", data, 5 * 60 * 1000);
  return data || null;
}
```

### Step 5c — All pages write to this one table
```ts
// app/dashboard/page.tsx → saves learning_velocity, retention_score, etc.
// app/career/page.tsx    → saves target_role, aligned_subjects, gap_skills
// app/copilot/page.tsx   → saves active_roadmap_subject, unit, total_units

// central-intelligence.ts reads from getUserInsights() in one call
// instead of separate dashboard/career/roadmap fetches
// This also reduces parallel calls from 7 down to 5
```

---

## Fix 6 — Onboarding Flow for New Users

**Problem:** Empty profile = intelligence package returns nothing useful. New users get zero benefit.

### Step 6a — Create `app/onboarding/page.tsx`
```ts
// Simple 3-step form shown on first visit:
// Step 1: "What's your name and university?" → saves to user profile JSON
// Step 2: "What subjects are you studying this semester?" → saves to user_profiles
// Step 3: "When is your next exam?" → saves exam date to user_insights

// After completion → redirect to home, never show again
// Store completion flag: localStorage.setItem("onboarding_done", "true")
```

### Step 6b — Gate the home page
```ts
// In app/page.tsx:
useEffect(() => {
  const done = localStorage.getItem("onboarding_done");
  if (!done) router.push("/onboarding");
}, []);
```

### Step 6c — Use onboarding data immediately in intelligence
```ts
// In central-intelligence.ts, if student profile is empty:
// Don't return empty proactiveInsights
// Instead return one onboarding nudge:

if (student.totalInteractions === 0) {
  return [{
    type: "onboarding",
    priority: "high",
    emoji: "👋",
    message: "This is the student's first session. Be welcoming. Ask what subject they need help with and what university they attend. Use this to build their profile.",
  }];
}
```

### Step 6d — Seed initial data from onboarding answers
```ts
// Right after onboarding completes:
// 1. Save name + university to user profile JSON
// 2. Create student_profile row in Supabase with their subjects as initial weak areas
// 3. Trigger copilot to pre-generate a roadmap for their first subject
// This way session 1 already has a roadmap, subjects, and profile data
```

---

## Fix Priority Order

| Fix | Impact | Effort | Do This |
|---|---|---|---|
| Fix 3 (stop repeating insights) | High — UX killer if not fixed | Low | **First** |
| Fix 6 (onboarding) | High — system is useless without data | Medium | **Second** |
| Fix 5 (Supabase dashboard store) | High — pages can't connect without it | Low | **Third** |
| Fix 1 (caching) | Medium — latency issue | Medium | Fourth |
| Fix 4 (prompt token cap) | Medium — cost + quality | Low | Fifth |
| Fix 2 (better intent) | Low — good enough for now | High | Last |
