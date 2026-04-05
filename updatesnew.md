# 🔌 Connect the Last 3 Isolated Pieces

## What's Being Connected

| Feature | Data It Has | Currently Goes To | After This |
|---|---|---|---|
| Sandbox / Prompt Builder | built prompts, topic, mode, favorites | nowhere — localStorage only | chat knows your saved prompts |
| Quiz results | score, wrong answers, topic, document | nowhere — lost on modal close | chat knows what you got wrong |
| Flashcard sessions | cards reviewed, topic, document | nowhere — lost on modal close | chat knows what you've reviewed |
| File upload history | document names, chunk count | current session only | chat knows what you've uploaded before |

---

## Part 1 — Sandbox Prompt Builder → Chat

### What the sandbox has
The `buildPrompt()` function in `app/sandbox/page.tsx` generates prompts like:
`"Give a concise concept refresh for TCP/IP. Format: list. Difficulty: medium..."`

It also has: `studyMode`, `studyTopic`, `difficulty`, `favorites[]`

Right now favorites are stored in `useState` — lost on page reload.

### Step 1a — Save sandbox activity to Supabase

Add to `app/api/study/generate/route.ts` (or create new `app/api/sandbox/save/route.ts`):

```ts
// POST /api/sandbox/save
// Called whenever user clicks "Save" on a prompt in sandbox

// Body:
{
  userId: string,
  topic: string,
  mode: string,          // "concept-refresh" | "formula-drill" | etc
  difficulty: string,
  prompt: string,        // the full built prompt text
}

// Save to Supabase:
await supabase.from("sandbox_prompts").insert({
  user_id: userId,
  topic,
  mode,
  difficulty,
  prompt_text: prompt,
  created_at: new Date().toISOString(),
});
```

### Step 1b — Add Supabase table
```sql
CREATE TABLE sandbox_prompts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  topic text,
  mode text,
  difficulty text,
  prompt_text text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX ON sandbox_prompts (user_id);
```

### Step 1c — Update sandbox page to call the API on Save
```ts
// In app/sandbox/page.tsx, replace the favorites useState with an API call:

// BEFORE:
const [favorites, setFavorites] = useState<string[]>([]);
// clicking Save: setFavorites(f => [...f, currentPrompt])

// AFTER:
async function handleSavePrompt(prompt: string) {
  // Keep local state for immediate UI feedback
  setFavorites(f => [...f, prompt]);
  
  // Also persist to Supabase
  await fetch("/api/sandbox/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: DEFAULT_USER_ID,
      topic: studyTopic,
      mode: studyMode,
      difficulty,
      prompt,
    }),
  });
}
```

### Step 1d — Load saved prompts from Supabase on page mount
```ts
// In app/sandbox/page.tsx, add useEffect:
useEffect(() => {
  async function loadSavedPrompts() {
    const res = await fetch(`/api/sandbox/prompts?userId=${DEFAULT_USER_ID}`);
    const data = await res.json();
    if (data.prompts) setFavorites(data.prompts.map((p: any) => p.prompt_text));
  }
  loadSavedPrompts();
}, []);
```

### Step 1e — Connect to central-intelligence.ts
```ts
// Add to lib/central-intelligence.ts parallel fetches:

// New fetch function in lib/sandbox-store.ts:
export async function getRecentSandboxTopics(userId: string): Promise<string[]> {
  const { data } = await supabase
    .from("sandbox_prompts")
    .select("topic, mode")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);
  return data?.map(d => d.topic).filter(Boolean) || [];
}

// Add to IntelligencePackage:
sandboxTopics: string[]; // recent topics the student has been building prompts for

// Add to buildUnifiedSystemPrompt() — in [STUDENT PROFILE] section:
// if sandboxTopics.length > 0:
// "Recently building exam prompts for: [topics]
//  These are active study areas — reference them if relevant."
```

---

## Part 2 — Quiz Results → Chat

### What the quiz module has
`QuizModule` in `app/components/interactive/QuizModule.tsx` has:
- `score` — how many correct
- `quizData` — all questions, correct answers, explanations
- `selectedAnswer` per question — which ones they got wrong

Right now when `isCompleted = true` it shows the score and that's it.
When user closes the modal, everything is gone.

### Step 2a — Create `app/api/quiz/result/route.ts`
```ts
// POST /api/quiz/result
// Called when quiz is completed (isCompleted becomes true)

// Body:
{
  userId: string,
  documentId: string,
  topic: string,          // from the document name or topic field
  totalQuestions: number,
  correctCount: number,
  score: number,          // 0-100 percentage
  wrongTopics: string[],  // questions the student got wrong
  timestamp: string,
}

// Save to Supabase:
await supabase.from("quiz_results").insert({
  user_id: userId,
  document_id: documentId,
  topic,
  total_questions: totalQuestions,
  correct_count: correctCount,
  score_percentage: score,
  wrong_questions: wrongTopics,
  created_at: new Date().toISOString(),
});

// Also update student weak areas if score < 60%:
if (score < 60) {
  // Add this topic to weak_topics in user_profiles
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("weak_topics")
    .eq("user_id", userId)
    .single();

  const existing = profile?.weak_topics || [];
  if (!existing.includes(topic)) {
    await supabase
      .from("user_profiles")
      .update({ weak_topics: [...existing, topic] })
      .eq("user_id", userId);
  }
}
```

### Step 2b — Add Supabase table
```sql
CREATE TABLE quiz_results (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  document_id text,
  topic text,
  total_questions integer,
  correct_count integer,
  score_percentage integer,
  wrong_questions text[],
  created_at timestamptz DEFAULT now()
);
CREATE INDEX ON quiz_results (user_id);
```

### Step 2c — Update QuizModule to call the API on completion
```ts
// In app/components/interactive/QuizModule.tsx
// Add props:
interface QuizModuleProps {
  quizData: QuizQuestion[];
  onClose?: () => void;
  documentId?: string;   // ← add
  topic?: string;        // ← add
  userId?: string;       // ← add
}

// Collect wrong questions during the quiz:
const [wrongQuestions, setWrongQuestions] = useState<string[]>([]);

// In handleSubmit(), when answer is wrong:
if (selectedAnswer !== currentQuestion.correctIndex) {
  setWrongQuestions(prev => [...prev, currentQuestion.question]);
}

// In handleNext(), when currentQuestionIndex === quizData.length - 1:
// Before setIsCompleted(true), call the API:
const finalScore = Math.round(((score + (isLastCorrect ? 1 : 0)) / quizData.length) * 100);

await fetch("/api/quiz/result", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    userId: userId || DEFAULT_USER_ID,
    documentId,
    topic: topic || "Unknown Topic",
    totalQuestions: quizData.length,
    correctCount: score + (isLastCorrect ? 1 : 0),
    score: finalScore,
    wrongTopics: wrongQuestions,
    timestamp: new Date().toISOString(),
  }),
});

setIsCompleted(true);
```

### Step 2d — Pass props from page.tsx to QuizModule
```ts
// In app/page.tsx, QuizModule is rendered like:
{activeStudyType === 'quiz' && <QuizModule quizData={studyData} onClose={closeStudyModal} />}

// Update to:
{activeStudyType === 'quiz' && (
  <QuizModule
    quizData={studyData}
    onClose={closeStudyModal}
    documentId={activeStudyDocId || undefined}
    topic={documents.find(d => d.id === activeStudyDocId)?.name || "Unknown"}
    userId={DEFAULT_USER_ID}
  />
)}
```

### Step 2e — Connect quiz results to central-intelligence.ts
```ts
// Add to lib/central-intelligence.ts:

// New function in lib/quiz-store.ts:
export async function getRecentQuizResults(userId: string) {
  const { data } = await supabase
    .from("quiz_results")
    .select("topic, score_percentage, wrong_questions, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);
  return data || [];
}

// Add to parallel fetches in assembleIntelligence()
// Add to IntelligencePackage:
recentQuizzes: Array<{
  topic: string;
  score: number;
  wrongQuestions: string[];
}>;

// Add to buildUnifiedSystemPrompt() — in [STUDENT PROFILE]:
// if recentQuizzes with score < 60:
// "Recent quiz struggles: scored X% on [topic] —
//  wrong on: [specific questions]
//  If this topic comes up, address these specific gaps."

// if recentQuizzes with score >= 80:
// "Recent quiz win: scored X% on [topic] — solid on this."
```

---

## Part 3 — Flashcard Sessions → Chat

### What the flashcard module has
`FlashcardModule` tracks `currentIndex` but doesn't track whether the student
knew the card or not. There's no "got it / didn't get it" mechanic.

This needs a small UX addition first.

### Step 3a — Add "Got it / Still learning" buttons to FlashcardModule
```ts
// In app/components/interactive/FlashcardModule.tsx
// After the card is flipped (isFlipped = true), show two buttons:

{isFlipped && (
  <div className="flex gap-4 mt-4">
    <Button
      variant="outline"
      className="border-green-500 text-green-600"
      onClick={() => handleKnew(currentIndex)}
    >
      ✓ Got it
    </Button>
    <Button
      variant="outline"
      className="border-red-400 text-red-500"
      onClick={() => handleDidntKnow(currentIndex)}
    >
      ✗ Still learning
    </Button>
  </div>
)}

// Track results:
const [knewCards, setKnewCards] = useState<number[]>([]);
const [didntKnowCards, setDidntKnowCards] = useState<number[]>([]);

function handleKnew(index: number) {
  setKnewCards(prev => [...prev, index]);
  handleNext(); // auto-advance
}

function handleDidntKnow(index: number) {
  setDidntKnowCards(prev => [...prev, index]);
  handleNext();
}
```

### Step 3b — Create `app/api/flashcard/result/route.ts`
```ts
// POST /api/flashcard/result
// Called when user finishes all flashcards

// Body:
{
  userId: string,
  documentId: string,
  topic: string,
  totalCards: number,
  knewCount: number,
  didntKnowCards: string[],  // front face text of cards they didn't know
}

// Save to Supabase:
await supabase.from("flashcard_sessions").insert({
  user_id: userId,
  document_id: documentId,
  topic,
  total_cards: totalCards,
  knew_count: knewCount,
  didnt_know_cards: didntKnowCards,
  created_at: new Date().toISOString(),
});

// If > 30% of cards were "still learning", add to SRS queue:
const struggleRatio = didntKnowCards.length / totalCards;
if (struggleRatio > 0.3) {
  // Add each struggled card as an SRS item
  for (const cardFront of didntKnowCards) {
    await supabase.from("srs_items").upsert({
      user_id: userId,
      topic_id: `flashcard-${topic}-${cardFront.slice(0, 20)}`,
      topic_name: cardFront,
      interval: 1,
      ease_factor: 2.0,
      next_review_date: new Date().toISOString(), // due immediately
    });
  }
}
```

### Step 3c — Add Supabase table
```sql
CREATE TABLE flashcard_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  document_id text,
  topic text,
  total_cards integer,
  knew_count integer,
  didnt_know_cards text[],
  created_at timestamptz DEFAULT now()
);
CREATE INDEX ON flashcard_sessions (user_id);
```

### Step 3d — Connect to central-intelligence.ts
```ts
// Add to parallel fetches:
export async function getRecentFlashcardSessions(userId: string) {
  const { data } = await supabase
    .from("flashcard_sessions")
    .select("topic, knew_count, total_cards, didnt_know_cards")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(3);
  return data || [];
}

// Add to IntelligencePackage:
recentFlashcards: Array<{
  topic: string;
  knewCount: number;
  totalCards: number;
  didntKnowCards: string[];
}>;

// Add to buildUnifiedSystemPrompt():
// if didntKnowCards.length > 0:
// "Flashcard gaps from [topic]: [list of specific cards they couldn't answer]
//  If any of these come up, address them specifically."
```

---

## Part 4 — File Upload History → Chat

### The current problem
Documents are uploaded to Supabase (`document_chunks` table) but the chat
only knows about documents in the CURRENT session via the `documents` state
in `page.tsx`. If you uploaded a PDF last week, this session doesn't know.

### Step 4a — Fetch upload history in central-intelligence.ts
```ts
// The document data already exists in Supabase — just query it

// Add to lib/central-intelligence.ts parallel fetches:
import { getDocumentsFromSupabase } from "./rag";

// Already imported — just add to assembleIntelligence():
getDocumentsFromSupabase(),  // ← add to Promise.allSettled

// Add to IntelligencePackage:
uploadHistory: Array<{
  name: string;
  type: string;
  chunkCount: number;
}>;

// Add to buildUnifiedSystemPrompt() — in [STUDENT PROFILE]:
// if uploadHistory.length > 0:
// "Previously uploaded documents: [list of names]
//  These are available for RAG retrieval. If the student references
//  any of these by topic or name, retrieve from them."
```

### Step 4b — Surface upload history in ChatPanel UI
```ts
// In app/components/ChatPanel.tsx
// The welcome message quick actions should show previously uploaded docs:

// In the welcome message section, add:
{uploadHistory.length > 0 && (
  <div className="uploaded-docs-hint">
    <p>📎 You have {uploadHistory.length} document(s) from previous sessions:</p>
    <ul>
      {uploadHistory.slice(0, 3).map(doc => (
        <li key={doc.name}
          onClick={() => handleSendMessage(`Summarise ${doc.name}`)}
        >
          📄 {doc.name}
        </li>
      ))}
    </ul>
  </div>
)}

// Fetch this from /api/documents on mount (already exists as an endpoint)
```

---

## The Key Insight — Quiz/Flashcard → SRS Loop

The most powerful connection is this chain:

```
Student does flashcards
  → marks 3 cards as "still learning"
    → those 3 cards automatically added to SRS queue
      → next session: "you have 3 reviews due"
        → chat mentions it
          → student reviews them
            → weak area confidence score goes up
              → eventually removed from weak areas list
```

This is the loop that makes the app feel genuinely intelligent.
Right now none of these pieces talk to each other.
Step 3b (flashcard → SRS) is the one that creates this loop.

---

## Implementation Order

| Step | What it enables | Effort |
|---|---|---|
| Step 2 (quiz → weak areas) | Quiz results automatically update weak areas in Supabase | Low |
| Step 3a (flashcard got-it buttons) | Needed before anything else in Part 3 | Low |
| Step 3b (flashcard → SRS) | The loop — most impactful connection | Medium |
| Step 4a (upload history in context) | Chat knows your previous docs | Very Low — data already exists |
| Step 2e / 3d (connect to intelligence) | Chat surfaces quiz/flashcard gaps | Low |
| Step 1 (sandbox → Supabase) | Saves prompts permanently | Medium |
| Step 1e (sandbox → chat context) | Chat knows active study topics | Low |