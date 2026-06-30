# GradPath AI — New User Onboarding Flow Spec (Option C)

## Overview

Replace the current small floating form with a **full-screen, one-question-at-a-time onboarding flow** that:
- Shows **only to new users** — never again after first completion or skip
- Covers the same 5 steps: Profile → Subjects → Goal → Materials → Analysis
- Feels minimal and modern — thin progress bar, centered single input, no card wrapper
- Lets users skip individual questions or skip the entire setup

---

## "New user only" logic — CRITICAL

### How to detect a new user

On every login, check Supabase for an `onboarding_completed` flag on the user's profile. If it does not exist or is `false`, show the onboarding. If `true`, skip directly to home.

```ts
// lib/onboarding.ts

import { createClient } from "@/lib/supabase/client";

export async function shouldShowOnboarding(): Promise<boolean> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", user.id)
    .single();

  // Show onboarding if profile doesn't exist OR flag is false/null
  return !profile?.onboarding_completed;
}
```

### Where to call this

In your auth callback or post-login redirect handler:

```ts
// app/auth/callback/route.ts  (or wherever you handle post-login redirect)

import { shouldShowOnboarding } from "@/lib/onboarding";

export async function GET(request: Request) {
  // ... existing auth exchange logic ...

  const showOnboarding = await shouldShowOnboarding();

  if (showOnboarding) {
    return NextResponse.redirect(new URL("/onboarding", request.url));
  }

  return NextResponse.redirect(new URL("/", request.url));
}
```

### Mark as complete

Call this when the user finishes the last step OR clicks "Skip setup":

```ts
export async function markOnboardingComplete(userId: string) {
  const supabase = createClient();
  await supabase
    .from("profiles")
    .upsert({ id: userId, onboarding_completed: true })
    .eq("id", userId);
}
```

### Database — add column if missing

```sql
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
```

---

## Questions flow (5 steps)

| Step | Question | Input type | Field saved to |
|------|----------|-----------|----------------|
| 1 | What's your name? | Text | `profiles.full_name` |
| 2 | Which university or college do you attend? | Text | `profiles.university` |
| 3 | What's your current semester or year? | Select / text | `profiles.semester` |
| 4 | What's your primary goal right now? | Option chips | `profiles.primary_goal` |
| 5 | Which subjects are you focusing on? | Tags input | `profiles.subjects` |

Goal options for step 4:
- Ace my exams
- Build a career roadmap
- Research for MS/PhD abroad
- Improve my CGPA
- Learn specific skills

---

## Component: `app/onboarding/page.tsx`

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { markOnboardingComplete } from "@/lib/onboarding";

const steps = [
  {
    id: "name",
    question: "What's your name?",
    hint: "We'll use this to personalise your experience",
    placeholder: "Enter your name",
    type: "text",
  },
  {
    id: "university",
    question: "Which university do you attend?",
    hint: "Helps us align content with your syllabus",
    placeholder: "e.g. VVP Engineering College, Rajkot",
    type: "text",
  },
  {
    id: "semester",
    question: "What semester or year are you in?",
    hint: "So we can suggest the right level of content",
    placeholder: "e.g. Semester 6 / 3rd year",
    type: "text",
  },
  {
    id: "goal",
    question: "What's your primary goal right now?",
    hint: "Pick the one that fits best",
    type: "chips",
    options: [
      "Ace my exams",
      "Build a career roadmap",
      "Research for MS/PhD abroad",
      "Improve my CGPA",
      "Learn specific skills",
    ],
  },
  {
    id: "subjects",
    question: "Which subjects are you focusing on?",
    hint: "Add as many as you like",
    placeholder: "e.g. Theory of Computation, DSA...",
    type: "text",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);

  const step = steps[currentStep];
  const progress = ((currentStep) / steps.length) * 100;

  async function saveAnswers(finalAnswers: Record<string, string>) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("profiles").upsert({
      id: user.id,
      full_name: finalAnswers.name || null,
      university: finalAnswers.university || null,
      semester: finalAnswers.semester || null,
      primary_goal: finalAnswers.goal || null,
      subjects: finalAnswers.subjects || null,
      onboarding_completed: true,
    });
  }

  async function handleContinue() {
    const updated = { ...answers, [step.id]: inputValue };
    setAnswers(updated);

    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
      setInputValue(updated[steps[currentStep + 1]?.id] || "");
    } else {
      // Last step — save and redirect
      setLoading(true);
      await saveAnswers(updated);
      router.push("/");
    }
  }

  async function handleSkipAll() {
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await markOnboardingComplete(user.id);
    router.push("/");
  }

  function handleSkipStep() {
    const updated = { ...answers, [step.id]: "" };
    setAnswers(updated);
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
      setInputValue(updated[steps[currentStep + 1]?.id] || "");
    } else {
      handleSkipAll();
    }
  }

  function handleChipSelect(option: string) {
    setInputValue(option);
  }

  return (
    <div className="onboarding-page">

      {/* Topbar */}
      <div className="onboarding-topbar">
        <div className="onboarding-logo">
          {/* Your existing logo component here */}
          GradPath <strong>AI</strong>
        </div>
        <button
          className="onboarding-skip-all"
          onClick={handleSkipAll}
          disabled={loading}
        >
          Skip setup
        </button>
      </div>

      {/* Progress bar */}
      <div className="onboarding-progress-track">
        <div
          className="onboarding-progress-bar"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question area */}
      <div className="onboarding-body">
        <div className="onboarding-content">

          <p className="onboarding-step-count">
            {currentStep + 1} of {steps.length}
          </p>

          <h1 className="onboarding-question">{step.question}</h1>
          <p className="onboarding-hint">{step.hint}</p>

          {/* Text input */}
          {step.type === "text" && (
            <input
              autoFocus
              type="text"
              className="onboarding-input"
              placeholder={step.placeholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleContinue()}
            />
          )}

          {/* Chip selector */}
          {step.type === "chips" && (
            <div className="onboarding-chips">
              {step.options?.map((opt) => (
                <button
                  key={opt}
                  className={`onboarding-chip ${inputValue === opt ? "selected" : ""}`}
                  onClick={() => handleChipSelect(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="onboarding-actions">
            <button
              className="onboarding-skip-step"
              onClick={handleSkipStep}
            >
              Skip this
            </button>
            <button
              className="onboarding-continue"
              onClick={handleContinue}
              disabled={loading}
            >
              {currentStep === steps.length - 1 ? "Finish" : "Continue"}
              <span aria-hidden="true"> →</span>
            </button>
          </div>

        </div>
      </div>

    </div>
  );
}
```

---

## CSS (`styles/onboarding.css`)

```css
/* ── Page shell ── */
.onboarding-page {
  min-height: 100vh;
  background: #0f0f11;
  display: flex;
  flex-direction: column;
  font-family: system-ui, sans-serif;
}

/* ── Topbar ── */
.onboarding-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}

.onboarding-logo {
  font-size: 15px;
  font-weight: 500;
  color: #fff;
}

.onboarding-logo strong {
  color: #a89af8;
}

.onboarding-skip-all {
  background: none;
  border: none;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.28);
  cursor: pointer;
  font-family: inherit;
  padding: 6px 10px;
  border-radius: 6px;
  transition: color 0.15s;
}

.onboarding-skip-all:hover {
  color: rgba(255, 255, 255, 0.55);
}

/* ── Progress bar ── */
.onboarding-progress-track {
  width: 100%;
  height: 2px;
  background: rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}

.onboarding-progress-bar {
  height: 100%;
  background: #7c6ff7;
  border-radius: 0 2px 2px 0;
  transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ── Body — center everything ── */
.onboarding-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.onboarding-content {
  width: 100%;
  max-width: 520px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

/* ── Step counter ── */
.onboarding-step-count {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.25);
  text-transform: uppercase;
  margin-bottom: 16px;
}

/* ── Question ── */
.onboarding-question {
  font-size: 26px;
  font-weight: 500;
  color: #fff;
  line-height: 1.3;
  margin-bottom: 8px;
}

/* ── Hint ── */
.onboarding-hint {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.3);
  margin-bottom: 32px;
  line-height: 1.5;
}

/* ── Text input ── */
.onboarding-input {
  width: 100%;
  background: rgba(255, 255, 255, 0.05);
  border: 0.5px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 14px 18px;
  font-size: 15px;
  color: #fff;
  font-family: inherit;
  text-align: center;
  outline: none;
  transition: border-color 0.15s;
  margin-bottom: 24px;
}

.onboarding-input::placeholder {
  color: rgba(255, 255, 255, 0.2);
}

.onboarding-input:focus {
  border-color: rgba(124, 111, 247, 0.5);
}

/* ── Chip selector (step 4) ── */
.onboarding-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-bottom: 28px;
}

.onboarding-chip {
  padding: 9px 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.04);
  border: 0.5px solid rgba(255, 255, 255, 0.1);
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}

.onboarding-chip:hover {
  background: rgba(124, 111, 247, 0.1);
  border-color: rgba(124, 111, 247, 0.3);
  color: #a89af8;
}

.onboarding-chip.selected {
  background: rgba(124, 111, 247, 0.15);
  border-color: rgba(124, 111, 247, 0.5);
  color: #a89af8;
}

/* ── Actions ── */
.onboarding-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.onboarding-skip-step {
  background: none;
  border: none;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.25);
  cursor: pointer;
  font-family: inherit;
  padding: 10px 4px;
  transition: color 0.15s;
}

.onboarding-skip-step:hover {
  color: rgba(255, 255, 255, 0.5);
}

.onboarding-continue {
  padding: 11px 24px;
  border-radius: 9px;
  background: #7c6ff7;
  border: none;
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.15s;
}

.onboarding-continue:hover {
  opacity: 0.88;
}

.onboarding-continue:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Transition between steps ── */
@keyframes slideUp {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}

.onboarding-content {
  animation: slideUp 0.3s ease forwards;
}

/* ── Reduced motion ── */
@media (prefers-reduced-motion: reduce) {
  .onboarding-progress-bar { transition: none; }
  .onboarding-content { animation: none; }
}
```

---

## Routing

Add the onboarding route to your Next.js app:

```
app/
└── onboarding/
    └── page.tsx     ← the component above
```

Protect it so only authenticated users can access it:

```ts
// middleware.ts — add to your existing matcher
export const config = {
  matcher: ["/onboarding", "/onboarding/:path*"],
};

// In middleware logic:
// if user is not authenticated → redirect to /sign-in
// if user IS authenticated AND onboarding_completed === true → redirect to /
```

---

## Supabase schema checklist

```sql
-- Run these if columns don't already exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS university TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS semester TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS primary_goal TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subjects TEXT;
```

---

## Design tokens — consistent with rest of app

| Property | Value |
|----------|-------|
| Background | `#0f0f11` — same as home/chat pages |
| Progress bar | `#7c6ff7` — purple accent |
| Input focus border | `rgba(124, 111, 247, 0.5)` |
| Selected chip | `rgba(124, 111, 247, 0.15)` border + bg |
| Continue button | `#7c6ff7` solid |
| Question font size | `26px / 500` |
| Max content width | `520px` centered |

---

## Checklist for Developer

- [ ] Add `onboarding_completed` column to `profiles` table in Supabase (SQL above)
- [ ] Add remaining profile columns: `full_name`, `university`, `semester`, `primary_goal`, `subjects`
- [ ] Create `lib/onboarding.ts` with `shouldShowOnboarding()` and `markOnboardingComplete()`
- [ ] Update auth callback route to check `shouldShowOnboarding()` and redirect to `/onboarding` if true
- [ ] Create `app/onboarding/page.tsx` with the component above
- [ ] Add `styles/onboarding.css` and import it in the onboarding page
- [ ] Add middleware to protect `/onboarding` — unauthenticated users → `/sign-in`
- [ ] Add middleware to redirect authenticated users with `onboarding_completed: true` away from `/onboarding` → `/`
- [ ] Test: new signup → lands on `/onboarding` → completes flow → redirected to `/` → re-login → goes straight to `/`
- [ ] Test: new signup → clicks "Skip setup" → `onboarding_completed` set to true → re-login → goes straight to `/`
- [ ] Test: existing user (already has `onboarding_completed: true`) → logs in → never sees `/onboarding`
- [ ] Test: step 4 (chips) — selecting a chip enables the Continue button correctly
- [ ] Test: Enter key on text inputs advances to next step
- [ ] Test: progress bar fills correctly across all 5 steps (20% → 40% → 60% → 80% → last step finish)
- [ ] Confirm the onboarding page does NOT render the sidebar or topbar from the main layout — it should be a standalone full-screen page (exclude it from the AppShell layout wrapper)
