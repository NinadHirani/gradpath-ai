# Exam Prompt Builder — Full Redesign Spec

## Goal

1. Remove the `About` tab entirely — replace with an inline description strip
2. Replace the `Study Mode` dropdown with clickable visual cards
3. Fix the color system: `#10a3f9` (blue) → `var(--accent-primary)` / `#8251ee` (purple)
   throughout the whole file — the page currently looks like a different product
4. Replace the pure string-concatenation `buildPrompt` helper with a real Groq API call
   that produces a genuinely refined, rubric-aligned exam prompt
5. Keep `Favorites` (save to `localStorage`) — it works fine and students love it

---

## Files touched

- `app/sandbox/page.tsx` — UI rewrite (layout, modes, color, remove About tab)
- `app/api/sandbox/build-prompt/route.ts` — **new file**, Groq-powered prompt generation
- `app/globals.css` — add `.sandbox-*` classes

Do NOT touch the Lab tab or its `/api/mini-gpt` / `/api/mini-gpt-karpathy` routes.

---

## 1. New API route — `app/api/sandbox/build-prompt/route.ts`

This replaces the client-side `buildPrompt` string concatenation with a real LLM call.
The LLM receives the student's config and returns a single, optimised exam prompt — not
an answer, just the prompt — that the student then pastes into Study AI.

```ts
import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { resolveRequestUserId } from "@/lib/request-auth";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymous: false });
  if (!auth.ok) return auth.response;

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

    if (!topic?.trim()) {
      return NextResponse.json(
        { error: "Topic is required to build a prompt." },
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

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      max_tokens: 400,
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: userMessage },
      ],
    });

    const prompt = response.choices[0]?.message?.content?.trim();
    if (!prompt) throw new Error("Empty response from Groq");

    return NextResponse.json({ success: true, prompt });
  } catch (error: any) {
    console.error("[sandbox/build-prompt]", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to build prompt" },
      { status: 500 }
    );
  }
}
```

---

## 2. `app/sandbox/page.tsx` — full replacement

Replace the entire file with the following. All existing state variables, handlers,
Lab tab logic, `CopyButton`, and `favorites` logic are preserved — only layout,
color, mode selector, and `handleBuild` change.

### Color: global find-replace in the file

Before any structural changes, do a find-replace:
```
"#10a3f9"                → "var(--accent-primary)"
"rgba(16,163,249"        → "rgba(130,81,238"
"rgba(16, 163, 249"      → "rgba(130,81,238"
"rgba(99,102,241"        → "rgba(130,81,238"
"linear-gradient(135deg,#10a3f9,#10a3f9)" → "var(--accent-primary)"
"color: \"#4338CA\""     → "color: \"var(--accent-primary)\""
```

This fixes the blue/purple mismatch in one pass. Apply BEFORE the structural changes
below so you're not hunting through replaced code.

### Remove the About tab

Delete the entire `{activeTab === "about" && (...)}` block and the
`[["study","🎯","Study"],["about","📖","About"]]` tab array.

Delete the `setActiveTab` state and the tab button row entirely.

### Add inline description strip

Replace the old tip banner (the blue `rgba(16,163,249,0.12)` bar that says "Tip:...")
at the top of the Study card with this two-part header, before the form grid:

```tsx
{/* Inline description — replaces About tab */}
<div style={{
  background: "rgba(130,81,238,0.06)",
  border: "1px solid rgba(130,81,238,0.15)",
  borderRadius: 10,
  padding: "10px 14px",
  marginBottom: 20,
  display: "flex",
  alignItems: "flex-start",
  gap: 10,
}}>
  <span style={{ fontSize: 14, marginTop: 1, flexShrink: 0 }}>💡</span>
  <p style={{ fontSize: 12, color: "#8b8b9e", lineHeight: 1.6 }}>
    This tool <strong style={{ color: "var(--accent-primary)", fontWeight: 500 }}>
    builds the prompt</strong> — not the answer. Configure your topic, mode, and
    constraints below, then click <strong style={{ color: "var(--accent-primary)", fontWeight: 500 }}>
    Build Prompt</strong> to get a ready-to-paste prompt for the Study AI.
  </p>
</div>

{/* Tip row */}
<div style={{
  display: "flex", alignItems: "center", justifyContent: "space-between",
  background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: 9, padding: "9px 13px", marginBottom: 20, gap: 12, flexWrap: "wrap",
}}>
  <p style={{ fontSize: 12, color: "#6b6b7e", flex: 1 }}>
    <span style={{ color: "#f5c57a", fontWeight: 700, marginRight: 6 }}>TIP</span>
    {MODE_TIPS[studyMode]}
  </p>
  <button onClick={handleRandomize} style={{
    display: "flex", alignItems: "center", gap: 6,
    fontSize: 12, fontWeight: 700, color: "#8b8b9e",
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 8, padding: "6px 14px", cursor: "pointer", flexShrink: 0,
  }}>
    <IconDice size={14} /> Randomize
  </button>
</div>
```

### Replace Study Mode dropdown with visual cards

Remove the `<Select label="Study Mode" .../>` field from the form grid.

Add this mode selector ABOVE the form grid (after the tip row):

```tsx
{/* Study mode cards */}
<p style={{ fontSize: 10, fontWeight: 700, color: "#5d5d6e", letterSpacing: "0.06em", marginBottom: 10 }}>
  STUDY MODE
</p>
<div style={{
  display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20,
}}>
  {MODES.map((m) => (
    <button
      key={m.value}
      onClick={() => setStudyMode(m.value)}
      style={{
        padding: "8px 16px",
        borderRadius: 9,
        border: `1px solid ${studyMode === m.value ? "rgba(130,81,238,0.4)" : "rgba(255,255,255,0.08)"}`,
        background: studyMode === m.value ? "rgba(130,81,238,0.12)" : "rgba(255,255,255,0.03)",
        cursor: "pointer",
        transition: "all 0.15s",
        textAlign: "left",
      }}
    >
      <div style={{
        fontSize: 12.5, fontWeight: 500, marginBottom: 2,
        color: studyMode === m.value ? "#fff" : "#8b8b9e",
      }}>
        {m.label}
      </div>
      <div style={{
        fontSize: 10,
        color: studyMode === m.value ? "var(--accent-primary)" : "#4a4a5a",
      }}>
        {MODE_HINTS[m.value]}
      </div>
    </button>
  ))}
</div>
```

Add this `MODE_HINTS` object alongside `MODE_TIPS` and `MODE_TEXT` in the data section:

```ts
const MODE_HINTS: Record<string, string> = {
  "concept-refresh":  "Key ideas, concisely",
  "formula-drill":    "Formulae + worked examples",
  "past-paper":       "Exam-format questions",
  "flashcards":       "Quick Q&A cards",
  "mistake-fix":      "Errors & how to fix them",
  "compare-contrast": "Side-by-side analysis",
  "case-study":       "Scenario analysis",
  "step-by-step":     "Guided solution walkthrough",
};
```

### Replace `handleBuild` with API call

Remove the existing `handleBuild` function and replace with:

```ts
const [isBuildingPrompt, setIsBuildingPrompt] = useState(false);
const [buildError, setBuildError] = useState<string | null>(null);

const handleBuild = async () => {
  if (!studyTopic.trim()) {
    setBuildError("Please enter a topic before building the prompt.");
    return;
  }
  setBuildError(null);
  setIsBuildingPrompt(true);
  setBuiltPrompt("");
  setEditingPrompt(null);

  try {
    const res = await fetch("/api/sandbox/build-prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: studyMode,
        topic: studyTopic,
        difficulty,
        answerFormat,
        sentences: constraints.sentences,
        bullets: constraints.bullets,
        hints: constraints.hints,
        rubric: constraints.rubric,
        includeExamples,
        includeReferences,
        followUpCount,
        recapStyle,
        customInstructions,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to generate prompt");
    }
    setBuiltPrompt(data.prompt);
  } catch (e: any) {
    setBuildError(e.message || "Something went wrong. Please try again.");
  } finally {
    setIsBuildingPrompt(false);
  }
};
```

### Update Build button to show loading state

Replace the existing Build button with:

```tsx
{buildError && (
  <p style={{ fontSize: 12, color: "#f08080", marginTop: 14, marginBottom: -6 }}>
    ⚠ {buildError}
  </p>
)}
<button
  onClick={handleBuild}
  disabled={isBuildingPrompt || !studyTopic.trim()}
  style={{
    marginTop: 20, width: "100%", padding: "13px",
    background: isBuildingPrompt || !studyTopic.trim()
      ? "rgba(130,81,238,0.35)"
      : "var(--accent-primary)",
    color: "#fff",
    fontSize: 14, fontWeight: 700,
    border: "none", borderRadius: 12,
    cursor: isBuildingPrompt || !studyTopic.trim() ? "not-allowed" : "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    transition: "background 0.15s",
  }}
>
  {isBuildingPrompt
    ? <><span className="copilot-spinner" style={{ width: 16, height: 16 }} /> Building prompt...</>
    : <><IconTarget color="#fff" size={16} /> Build Prompt</>
  }
</button>
```

### Add loading skeleton for generated prompt

When `isBuildingPrompt` is true and `builtPrompt` is empty, show a skeleton below
the build button instead of nothing:

```tsx
{isBuildingPrompt && (
  <div style={{
    background: "#171717", border: "1px solid #2a2a2a",
    borderRadius: 16, padding: 20, marginTop: 0,
  }}>
    <div style={{ height: 12, width: "30%", background: "#2a2a2a", borderRadius: 6, marginBottom: 14 }} />
    {[100, 85, 92, 70].map((w, i) => (
      <div key={i} style={{
        height: 10, width: `${w}%`, background: "#1f1f1f",
        borderRadius: 5, marginBottom: 10,
        animation: "pulse 1.5s ease-in-out infinite",
        animationDelay: `${i * 0.1}s`,
      }} />
    ))}
  </div>
)}
```

Add the pulse animation to `app/globals.css` if not already present:
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
```

---

## 3. CSS (`app/globals.css`)

The sandbox page uses inline styles almost entirely (existing pattern). No new
CSS classes needed beyond the `@keyframes pulse` above and confirming
`var(--accent-primary)` resolves to `#8251ee` in the existing token set.

---

## Summary of what changes vs. what stays

| What changes | What stays |
|---|---|
| About tab removed | Lab tab + all `/api/mini-gpt` logic |
| Study Mode: dropdown → visual cards | `CopyButton`, `favorites`, `localStorage` sync |
| Blue `#10a3f9` → purple `#8251ee` | All state variable names and types |
| `handleBuild`: string concat → Groq API | `handleRandomize`, `Toggle`, `Select`, `Input` components |
| Build button: loading state + error | Generated prompt display, Edit, Save to Favorites |
| Inline description strip replaces About | `MODES`, `MODE_TIPS`, `MODE_TEXT` data arrays |

## What NOT to change

- `lib/types.ts` `SandboxStudyMode` type — add new values if adding new modes, otherwise leave
- `app/components/PromptWidgets.tsx` — unused by this page, leave as-is
- `lib/prompts/chat-system.ts` — separate system, not related
- The `labStatus`, `runLabTrain`, `runLabGenerate` state and functions — Lab tab unchanged
