# 🔗 Connect Isolated Pages to the Brain — Implementation Steps

## The Problem
Dashboard, Copilot, PYQ, and Career pages all have great data but they're
strangers to the chat. Chat never knows what's on those pages.

---

## Step 5 — Connect Dashboard → Chat

The dashboard has learning velocity, retention scores, and session analytics.
Chat should know this without the user having to repeat it.

### 5a. Create `lib/dashboard-store.ts`
```ts
// A lightweight in-memory + localStorage store for dashboard insights
// that the chat route can read

export interface DashboardInsights {
  learningVelocity: "up" | "down" | "stable" | null;  // week over week
  retentionScore: number | null;                        // 0-100
  mostStudiedSubject: string | null;
  weakestSubject: string | null;
  lastUpdated: number;
}

// Write from dashboard page after it calculates analytics
export function saveDashboardInsights(userId: string, insights: DashboardInsights): void

// Read from central-intelligence.ts during context assembly
export function getDashboardInsights(userId: string): DashboardInsights | null
```

### 5b. Update `app/dashboard/page.tsx`
```ts
// After fetching analytics data, call:
import { saveDashboardInsights } from "@/lib/dashboard-store";

// At end of data load:
saveDashboardInsights(userId, {
  learningVelocity: calculateVelocity(sessions),
  retentionScore: calculateRetention(interactions),
  mostStudiedSubject: getMostStudied(interactions),
  weakestSubject: weakAreas[0] || null,
  lastUpdated: Date.now(),
});
```

### 5c. Update `lib/central-intelligence.ts`
```ts
// Add to parallel fetches in assembleIntelligence():
import { getDashboardInsights } from "./dashboard-store";

// Add to Promise.allSettled([...]):
getDashboardInsights(userId),

// Add to IntelligencePackage type:
dashboard: {
  learningVelocity: "up" | "down" | "stable" | null;
  retentionScore: number | null;
} | null;

// Add to buildUnifiedSystemPrompt() — in [TODAY'S CONTEXT] section:
// if dashboard?.learningVelocity === "down":
//   "⚠️ Student's learning velocity dropped this week. Be especially encouraging."
// if dashboard?.retentionScore < 40:
//   "⚠️ Low retention score. Use more examples and analogies."
```

---

## Step 6 — Connect Copilot Roadmap → Chat

If a student generated a roadmap on `/copilot`, the chat should know
"you're on Unit 3 of your DBMS roadmap" without being told.

### 6a. Update `lib/copilot-engine.ts`
```ts
// After runFullPipeline() generates a roadmap, save the active roadmap:
import { supabase } from "./supabase";

export async function saveActiveRoadmap(userId: string, roadmap: Roadmap, subject: string) {
  await supabase.from("active_roadmaps").upsert({
    user_id: userId,
    subject,
    roadmap_data: roadmap,
    current_unit: 1,
    updated_at: new Date().toISOString(),
  });
}

export async function getActiveRoadmap(userId: string) {
  const { data } = await supabase
    .from("active_roadmaps")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();
  return data || null;
}
```

### 6b. Update `app/copilot/page.tsx`
```ts
// After roadmap is generated, save it:
import { saveActiveRoadmap } from "@/lib/copilot-engine";
await saveActiveRoadmap(userId, roadmap, subject);
```

### 6c. Update `lib/central-intelligence.ts`
```ts
// Add to parallel fetches:
import { getActiveRoadmap } from "./copilot-engine";

// Add to Promise.allSettled([...]):
getActiveRoadmap(userId),

// Add to IntelligencePackage:
activeRoadmap: {
  subject: string;
  currentUnit: number;
  totalUnits: number;
} | null;

// Add to buildUnifiedSystemPrompt() — in [TODAY'S CONTEXT]:
// if activeRoadmap:
//   "Active Roadmap: Student is on Unit X of Y in [Subject].
//    If the question relates to this subject, reference their current progress."
```

### 6d. Add Supabase table
```sql
-- Run in Supabase SQL editor:
CREATE TABLE active_roadmaps (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  subject text NOT NULL,
  roadmap_data jsonb,
  current_unit integer DEFAULT 1,
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX ON active_roadmaps (user_id);
```

---

## Step 7 — Connect PYQ → Chat (inline, no page switch needed)

Currently PYQ analysis only lives on `/pyq`. Chat should get exam frequency
data automatically for any relevant query.

### 7a. This is already handled in `central-intelligence.ts` Step 1
The PYQ branch already runs `generateExamStrategy()` when exam keywords
are detected. No additional file changes needed.

### 7b. Make it richer — add topic frequency extraction
```ts
// In lib/pyq-analyzer.ts, add a new export:
export async function getTopicFrequencies(
  store: PYQStore,
  subject?: string
): Promise<Array<{ topic: string; frequency: number; percentage: number }>>

// This returns topics sorted by how often they appear in past papers.
// central-intelligence.ts can then inject:
// "Top exam topics for [Subject]: X (appeared in 80%), Y (70%), Z (60%)"
```

### 7c. Update central-intelligence.ts exam section
```ts
// In assembleIntelligence(), in the PYQ branch:
const [strategy, frequencies] = await Promise.all([
  generateExamStrategy(store, academicContext.subject ?? undefined),
  getTopicFrequencies(store, academicContext.subject ?? undefined),
]);

examContext = {
  hasData: !!strategy,
  strategy,
  topicFrequencies: frequencies.slice(0, 5), // top 5 topics
  relevanceScore: ...
};

// In buildUnifiedSystemPrompt(), in [EXAM INTELLIGENCE]:
// List the top 5 topics with their frequency percentages
```

---

## Step 8 — Connect Career → Chat

If the student's career goal is known (from `/career` page),
the AI should reference it when explaining topics.

### 8a. Update `lib/career-engine.ts`
```ts
// Add export to save career profile:
export async function saveCareerProfile(userId: string, profile: {
  targetRole: string;
  requiredSkills: string[];
  gapSkills: string[];        // skills they don't have yet
  alignedSubjects: string[];  // subjects relevant to their goal
}): Promise<void>

export async function getCareerProfile(userId: string): Promise<CareerProfile | null>
```

### 8b. Update `app/career/page.tsx`
```ts
// After career analysis completes, save the profile:
import { saveCareerProfile } from "@/lib/career-engine";
await saveCareerProfile(userId, analysisResult);
```

### 8c. Update `lib/central-intelligence.ts`
```ts
// Add to parallel fetches:
import { getCareerProfile } from "./career-engine";
getCareerProfile(userId),

// Add to IntelligencePackage:
careerProfile: {
  targetRole: string;
  alignedSubjects: string[];
  gapSkills: string[];
} | null;

// Add to buildUnifiedSystemPrompt() — in [STUDENT PROFILE] section:
// if careerProfile:
//   "Career Goal: [targetRole]
//    Relevant to their goal: [alignedSubjects]
//    Skills to develop: [gapSkills]
//    Reference career alignment naturally when it adds value."
```

---

## Step 9 — Proactive Daily Briefing (surfaced in chat automatically)

When the user opens the app, the AI should immediately know what to focus on
— without being asked.

### 9a. Update `app/components/ChatPanel.tsx`
```ts
// On component mount, if it's a new session (no sessionId):
// Fetch a quick briefing and show it as the welcome message

useEffect(() => {
  if (!sessionId) {
    fetchDailyBriefing();
  }
}, []);

async function fetchDailyBriefing() {
  const res = await fetch("/api/mentor/daily-briefing");
  const data = await res.json();
  if (data.briefing) {
    setMessages([{
      id: "daily-briefing",
      role: "assistant",
      content: data.briefing,
      timestamp: new Date(),
      isBriefing: true,
    }]);
  }
}
```

### 9b. Create `app/api/mentor/daily-briefing/route.ts`
```ts
// GET handler — returns a personalized daily briefing
// Uses assembleIntelligence() with a fixed message "what should I study today"
// Returns the AI's response as the briefing text
// Cache for 1 hour so it doesn't hit the LLM on every page load
```

---

## Priority Order

| Step | What It Unlocks | Effort |
|---|---|---|
| Step 1+2 (central-intelligence) | Everything — the core brain | High |
| Step 6 (copilot → chat) | "You're on Unit 3 of your roadmap" | Medium |
| Step 7 (PYQ → chat) | Exam frequency in every explanation | Low (mostly done) |
| Step 9 (daily briefing) | Proactive welcome message | Medium |
| Step 5 (dashboard → chat) | Velocity/retention aware responses | Medium |
| Step 8 (career → chat) | Career-aligned explanations | Low |
