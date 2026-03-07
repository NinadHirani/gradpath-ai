# 🧠 Central Intelligence — Implementation Steps

## What This Does
Replaces the fragmented calls in `app/api/chat/route.ts` with one unified brain that:
- Runs ALL context (RAG, student memory, SRS reviews, PYQ, profile) **in parallel**
- Classifies intent **semantically** instead of brittle keyword regex
- Generates **proactive insights** without being asked
- Builds **one system prompt** with actual student data

---

## Step 1 — Create `lib/central-intelligence.ts`

Create the file. It needs these sections in order:

### 1a. Imports
```ts
import { getStudentProfile, getWeakAreas, getStrongAreas, getLearningStats } from "./student-memory";
import { getUserProfile } from "./user-profile-json";
import { parseAcademicContext } from "./context-engine";
import { getDueReviews, type SRSItem } from "./srs-engine";
import { getPYQStore } from "./pyq-store";
import { generateExamStrategy } from "./pyq-analyzer";
import { retrieveContext, type RAGConfig } from "./rag";
import { generateEmbedding } from "./embeddings";
```

### 1b. Types to define
```ts
export interface ProactiveInsight {
  type: "srs_due" | "high_exam_priority" | "weakness_detected" | "repeated_topic";
  priority: "high" | "medium" | "low";
  emoji: string;
  message: string; // injected into system prompt
}

export interface IntelligencePackage {
  message: string;
  userId: string;
  academicContext: ReturnType<typeof parseAcademicContext>;
  student: {
    name: string | null;
    university: string | null;
    weakAreas: string[];
    strongAreas: string[];
    totalInteractions: number;
    repeatedQuestions: string[];
  };
  exam: {
    hasData: boolean;
    strategy: string | null;
    relevanceScore: number; // 0-1
  };
  reviews: {
    dueCount: number;
    dueTopics: string[];
  };
  documents: {
    hasDocuments: boolean;
    retrievedText: string | null;
    sources: Array<{ documentName: string; chunkIndex: number; score: number }>;
  };
  proactiveInsights: ProactiveInsight[];
  primaryIntent: "explain_concept" | "exam_prep" | "generate_roadmap" | "daily_guidance" | "profile_inquiry" | "document_query" | "casual_conversation" | "unknown";
  intentConfidence: number;
  assemblyTimeMs: number;
  errors: string[];
}
```

### 1c. Intent classifier function
Replace the regex patterns in `agent-router.ts` with a scoring system:

```ts
// Define keyword signals per intent with weights
// Score each intent by: how many keywords match × keyword length × weight
// Return the highest scoring intent + confidence (topScore / totalScore)

// Key signals to include:
// "explain_concept" — what is, explain, how does, difference between, eli5
// "exam_prep"       — exam, pyq, important topics, marks, pattern, revision  (weight: 1.2)
// "generate_roadmap"— study plan, roadmap, schedule, prepare for             (weight: 1.1)
// "daily_guidance"  — what to study today, daily plan, where to start        (weight: 1.3)
// "profile_inquiry" — my weak areas, my progress, how am I doing             (weight: 1.2)
// "document_query"  — in the document, from the pdf, uploaded, the notes     (weight: 1.5)
// Boost document_query +0.3 if hasDocuments is true
// Boost casual_conversation +0.4 if message.length < 25
// Fallback: if no signal fires and message.length > 20 → explain_concept
```

### 1d. Proactive insights generator function
```ts
// Takes: message, student, reviews, exam, intent
// Returns: ProactiveInsight[]

// Rule 1 — SRS due reviews (skip if intent is daily_guidance, already handled)
//   if reviews.dueCount > 0 → insight type "srs_due"
//   message: "You have X topics due for spaced review: [list]. Mention naturally."
//   priority: "high" if dueCount >= 5, else "medium"

// Rule 2 — High exam frequency
//   if exam.hasData && exam.relevanceScore > 0.5 && intent === "explain_concept"
//   → insight type "high_exam_priority"
//   message: "This topic has high exam frequency. Emphasise definition, types, examples."

// Rule 3 — Repeated question
//   Check if any word (length > 4) in the message matches student.repeatedQuestions
//   → insight type "repeated_topic"
//   message: "Student has asked this multiple times. Focus on the core conceptual gap."

// Rule 4 — Weak area matched
//   Check if any word in the query matches a tracked weak area
//   (skip if already flagged as repeated)
//   → insight type "weakness_detected"
//   message: "[Topic] is a tracked weak area. Structure explanation with extra clarity."
```

### 1e. Main export — `assembleIntelligence()`
```ts
export async function assembleIntelligence(
  message: string,
  userId: string,
  sessionId: string | undefined,
  embeddingConfig: { apiKey: string; baseUrl: string; model: string }
): Promise<IntelligencePackage>

// Inside this function:
// 1. parseAcademicContext(message)
//
// 2. Run these in Promise.allSettled([...]) — ALL IN PARALLEL:
//    - getStudentProfile(userId)
//    - getWeakAreas(userId)
//    - getStrongAreas(userId)
//    - getLearningStats(userId)
//    - getUserProfile(userId)  ← wrap in Promise.resolve()
//    - getDueReviews(userId)
//    - RAG: generateEmbedding(message, embeddingConfig)
//           then retrieveContext(message, embedding, apiKey, RAG_CONFIG)
//           wrap in try/catch, return { context: null, sources: [] } on failure
//
// 3. Unpack each result safely:
//    const weakAreas = result.status === "fulfilled" ? result.value : []
//    (never throw — failed context = empty, not crash)
//
// 4. PYQ — only run if exam keywords detected in message:
//    keywords: ["exam","important","marks","pyq","paper","weightage","revision","prepare","pattern"]
//    if match: getPYQStore() → generateExamStrategy(store, academicContext.subject ?? undefined)
//    NOTE: generateExamStrategy signature is (store, subject?, intent?) — NOT (store, message)
//
// 5. Classify intent: classifyIntent(message, documents.hasDocuments)
//
// 6. Generate proactive insights
//
// 7. Return the full IntelligencePackage
```

### 1f. System prompt builder — `buildUnifiedSystemPrompt()`
```ts
export function buildUnifiedSystemPrompt(
  intelligence: IntelligencePackage,
  mode: string
): string

// Build as an array of sections, joined by "\n\n"
// Section order:
//
// [1] CORE IDENTITY (~4 lines)
//   "You are an AI Academic Strategist. You know this student personally.
//    You have their profile, weak areas, due reviews, and exam data.
//    Use ALL of this to give personalised, proactive, helpful responses.
//    Never say 'I don't have access to...' — you do."
//
// [2] STUDENT PROFILE (only if name/university/weakAreas exist)
//   Name, University, Semester, Subject, Weak Areas, Strong Areas, Total Sessions
//
// [3] TODAY'S CONTEXT (only if reviews.dueCount > 0 or proactiveInsights.length > 0)
//   SRS reviews due + proactive insights
//   End with: "Weave these insights naturally — don't list them mechanically."
//
// [4] DOCUMENT CONTEXT (only if documents.retrievedText exists)
//   Label: [DOCUMENT CONTEXT — USE AS PRIMARY SOURCE]
//   Include the retrieved text + source list
//
// [5] EXAM INTELLIGENCE (only if exam.hasData && exam.strategy)
//   Label: [EXAM INTELLIGENCE]
//   Include the strategy text
//
// [6] MODE INSTRUCTIONS
//   Study mode:      intuition → core ideas → how it works → example → mistakes → exam takeaway
//   DeepExplore:     Concept Overview → Definition → Framework → Related → Insight → Applications
//
// [7] RESPONSE RULES (concise)
//   - No "Sure!", "Certainly!", "Of course!"
//   - No "Hope this helps!"
//   - Don't mention AI limitations
//   - LaTeX for all math ($formula$)
//   - Mermaid diagrams for processes
//   - Lead with the answer, then explain
```

### 1g. Daily briefing helper — `generateDailyBriefing()`
```ts
export function generateDailyBriefing(intelligence: IntelligencePackage): string
// Called when primaryIntent === "daily_guidance"
// Returns a structured context block appended to the system prompt:
//
// [DAILY BRIEFING — USE THIS TO ANSWER]
// Due reviews today: X topics — [list]
// Weak areas to address: [list]
// Exam data available: yes/no
//
// INSTRUCTION: Give a specific actionable daily plan.
// Suggest: (1) start with due reviews, (2) tackle one weak area, (3) learn one new topic.
// Keep it energetic and motivating. Max 200 words.
```

---

## Step 2 — Update `app/api/chat/route.ts`

### 2a. Add import at top
```ts
import {
  assembleIntelligence,
  buildUnifiedSystemPrompt,
  generateDailyBriefing,
} from "@/lib/central-intelligence";
```

### 2b. Remove these imports (no longer needed directly)
```ts
// DELETE these — central-intelligence handles them internally:
import { retrieveContext, getDocumentsFromSupabase, RAGConfig, getStats } from "@/lib/rag";
import { generateEmbedding } from "@/lib/embeddings";
import { parseAcademicContext, getContextForPrompt, AcademicContext } from "@/lib/context-engine";
import { getStudentProfile, getWeakAreas, getStrongAreas, getLearningStats } from "@/lib/student-memory";
import { detectAndExecuteTool, ToolResult } from "@/lib/agent-router";
import { analyzeMessageForWeakness, generateWeaknessPromptAddition } from "@/lib/weakness-analyzer";
// Keep these — still used:
import { getUserProfile, updateUserProfile, extractFactsFromMessage } from "@/lib/user-profile-json";
import { getOrCreateSession, addMessage, getConversationContext, ... } from "@/lib/chat-history";
import { resolveRequestUserId } from "@/lib/request-auth";
```

### 2c. Replace the giant body of POST() with this flow
```ts
// 1. Validate request (keep existing validateRequest())
// 2. Resolve userId (keep existing resolveRequestUserId())
// 3. Session management (keep existing session logic)
// 4. Fetch conversation history BEFORE saving user message (keep as-is)

// 5. REPLACE everything from "const academicContext = ..." down to "buildSystemPrompt(...)" with:
const intelligence = await assembleIntelligence(
  message,
  userId,
  currentSessionId,
  {
    apiKey: config.embeddingApiKey || config.apiKey,
    baseUrl: config.embeddingBaseUrl,
    model: config.embeddingModel,
  }
);

let systemPrompt = buildUnifiedSystemPrompt(intelligence, mode);

// Append daily briefing if user is asking what to study today
if (intelligence.primaryIntent === "daily_guidance") {
  systemPrompt += "\n\n" + generateDailyBriefing(intelligence);
}

// 6. LLM call — keep existing Groq → OpenRouter fallback logic unchanged

// 7. Save messages — keep as-is

// 8. Auto-update profile from extractFactsFromMessage — keep as-is

// 9. Return response — update to include intelligence metadata:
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
  // New — expose intelligence metadata to frontend
  intelligence: {
    primaryIntent: intelligence.primaryIntent,
    proactiveInsights: intelligence.proactiveInsights.map(i => ({
      type: i.type,
      emoji: i.emoji,
      priority: i.priority,
    })),
    assemblyTimeMs: intelligence.assemblyTimeMs,
  },
});
```

---

## Step 3 — Test It Works

Run these in order and check terminal output:

```bash
# 1. Start dev server
npm run dev

# 2. Test basic explain — should show intent: explain_concept
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "explain normalisation in DBMS", "mode": "study"}'

# 3. Test daily guidance — should trigger generateDailyBriefing()
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "what should I study today", "mode": "study"}'

# 4. Test exam prep — should run PYQ branch
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "what are the most important topics for my DBMS exam", "mode": "study"}'
```

**What to verify in terminal logs:**
- `[Chat] Intelligence assembled in Xms` — should be under 500ms
- `intent: explain_concept` / `exam_prep` / `daily_guidance` — correct classification
- `proactiveInsights: X` — number of insights generated
- No crashes if Supabase/SRS/PYQ returns empty data

---

## Step 4 — Cleanup (after confirming it works)

- Delete `lib/agent-router.ts` — replaced by central-intelligence intent classifier
- Delete `lib/weakness-analyzer.ts` — replaced by proactive insight generator  
- Remove unused imports from `app/api/chat/route.ts`
- Remove all the `console.log("[DEBUG]...")` blocks in the old route — they were debug noise

---

## What Changes for the User

| Before | After |
|---|---|
| AI only uses RAG context | AI uses RAG + student memory + SRS + PYQ + profile all at once |
| Must say exact keywords to trigger tools | Natural language understood semantically |
| Weak areas tracked but never mentioned | AI naturally surfaces "you've asked this 3 times" type insights |
| SRS reviews sit silently in DB | AI mentions due reviews in every relevant response |
| PYQ data only visible on /pyq page | PYQ frequency injected into any exam-related explanation |
| System prompt = 4000 tokens of formatting rules | System prompt = actual student data + concise mode rules |
