# Goal-Based AI Study Path Generator — Implementation Plan

> **Priority:** P3.5 in [PLAN.md](file:///Users/ninadhirani/Desktop/ai-project/PLAN.md) (after Auth, Memory, Performance, Onboarding basics)
> **Prerequisite:** P0 Auth must be complete (auth is already wired — middleware + login/signup exist)
> **Estimated Time:** ~18 hours across 4 phases
> **Decisions:** All 24 decisions from [GRILL_DECISIONS.md](file:///Users/ninadhirani/Desktop/ai-project/GRILL_DECISIONS.md) are incorporated

---

## User Review Required

> [!IMPORTANT]
> **Decision 17 (Topic Diff UI)** is the highest-risk item in this plan. It adds ~5 hours and significant edge-case complexity. If timeline pressure hits, this is the first candidate to defer to v1.1 — the fallback (archive + regenerate) can be swapped in with ~1 hour of work.

> [!WARNING]
> **Prerequisite check**: This plan assumes P0 (Auth) is complete. The onboarding page at [app/onboarding/page.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/onboarding/page.tsx) and middleware at [middleware.ts](file:///Users/ninadhirani/Desktop/ai-project/middleware.ts) are already wired with Supabase auth. If auth is still broken, fix that first.

---

## Proposed Changes

### Phase A — Foundation (Database + Engine) — ~5 hours

**Skills activated:** `database`, `typescript-pro`, `nextjs-best-practices`, `ai-ml`

---

#### [NEW] `migrations/003_study_path_tables.sql`

Full migration for the 5 new tables. Following `database` skill patterns (proper constraints, indexes, RLS).

```sql
-- Tables created (from spec Section 12):
-- 1. study_plans         — Core plan with exam metadata
-- 2. study_plan_topics   — Extracted topics with priority scores
-- 3. study_plan_tasks    — Daily task schedule
-- 4. study_plan_topic_notes — Cached AI-generated notes (lazy)
-- 5. study_plan_progress — Aggregated progress snapshot

-- Key design decisions applied:
-- • UNIQUE constraint on (user_id) WHERE status='active' (Decision 5: 1 active plan)
-- • readiness_score INTEGER instead of predicted_grade TEXT (Decision 22)
-- • RLS enabled on all tables with user_id-based policies
```

**Indexes (per `database` skill — index what you query):**
- `study_plan_tasks(plan_id, scheduled_date)` — daily task lookup
- `study_plan_tasks(plan_id, status)` — completion tracking
- `study_plan_topics(plan_id, order_index)` — sequential topic display
- `study_plans(user_id) WHERE status = 'active'` — partial unique index

Also update [supabase-schema.sql](file:///Users/ninadhirani/Desktop/ai-project/supabase-schema.sql) with the new tables appended.

---

#### [NEW] `lib/llm-provider.ts`

LLM abstraction layer (Decision 11: Groq primary → OpenAI fallback). Following `ai-ml` skill patterns.

```typescript
// Extends groq-key-manager.ts pattern
// - Tries Groq (llama-3.3-70b-versatile) first
// - On 429/500/timeout: rotates Groq keys via groqKeyManager
// - When all Groq keys exhausted: falls back to OpenAI GPT-4o
// - Exports: llmComplete(prompt, options) → string
// - Exports: llmCompleteJSON<T>(prompt, schema) → T (with JSON validation)
```

**Integration with existing code:**
- Imports [groq-key-manager.ts](file:///Users/ninadhirani/Desktop/ai-project/lib/groq-key-manager.ts) for Groq rotation
- New env var: `OPENAI_API_KEY` (add to `.env.example`)
- Used by all new LLM calls (topic extraction, note generation)

---

#### [NEW] `lib/topic-extractor.ts`

LLM prompt + JSON parser for extracting topics from RAG chunks. Following `ai-ml` skill (structured output patterns).

```typescript
// Input: document chunks (from existing RAG pipeline)
// Output: TopicExtractionResult[]
// Uses llm-provider.ts for the LLM call
// Prompt from spec Section 5, Step 2
// Validates JSON output with Zod schema (typescript-pro skill)
// Caches results in study_plan_topics table
```

---

#### [NEW] `lib/study-path-scheduler.ts`

Timeline construction engine. Core algorithm from spec Section 5, Steps 3-6.

```typescript
// Exports:
// - buildTimeline(topics, examDate, dailyHours, confidence) → ScheduledTask[]
// - reschedule(plan, trigger) → ScheduledTask[] (Decision 18: silent)

// Algorithm:
// 1. Score topics: difficultyScore formula (spec 5.3)
// 2. Prioritize: priorityScore formula (spec 5.5)
// 3. Construct timeline: 70/15/10/5 split (spec 5.6)
// 4. Insert revision days every 5th day
// 5. Place mock tests at 70%, 85%, 95%

// Rescheduling triggers (Decision 18 — silent, no notifications):
// - missed_session: redistribute across next 2 days
// - poor_quiz: insert review task, push back lowest priority
// - early_completion: surface next day's first task as bonus
// - exam_date_changed: full recalculation, lock completed items
```

---

#### [NEW] `lib/study-path-engine.ts`

Orchestrator that replaces [roadmap-preview.ts](file:///Users/ninadhirani/Desktop/ai-project/lib/roadmap-preview.ts). Wires RAG → topic extraction → scheduling → DB save.

```typescript
// Exports:
// - generateStudyPlan(userId, input) → StudyPlan (full pipeline)
// - generateFallbackPlan(userId, subjectName, examDate) → StudyPlan (Decision 16: no materials)
// - upgradePlanWithMaterials(planId, documentIds) → TopicDiff (Decision 17)
// - applyTopicDiff(planId, acceptedChanges) → StudyPlan

// Integration points:
// - Uses lib/rag.ts for document chunk retrieval (existing)
// - Uses lib/topic-extractor.ts for LLM topic extraction (new)
// - Uses lib/study-path-scheduler.ts for timeline building (new)
// - Uses lib/srs-engine.ts for SRS item creation (existing)
// - Reads pyq data from lib/pyq-visualization.ts (existing)
// - Reads profile from lib/central-intelligence.ts (existing)
// - Credits check via lib/credits-system.ts (existing, extended)
```

---

#### [NEW] `lib/study-path-types.ts`

TypeScript type definitions. Following `typescript-pro` skill (discriminated unions, branded types).

```typescript
// Core types:
// StudyPlan, StudyPlanTopic, StudyPlanTask, TopicNote, PlanProgress
// TaskType = 'learn' | 'practice' | 'quiz' | 'review' | 'mock_test'
// TaskStatus = 'pending' | 'completed' | 'skipped' | 'rescheduled'
// PlanStatus = 'active' | 'completed' | 'paused' | 'archived'
// RescheduleTrigger = 'missed_session' | 'poor_quiz' | 'early_completion' | 'exam_date_changed'
// TopicDiff = { added: Topic[], modified: Topic[], removed: Topic[] }

// Utility:
// mapQuizScoreToSRSQuality(score: number): 1|2|3|4|5 (Decision 19)
// checkTopicCompletion(tasks: Task[]): boolean (Decision 14: any 2 of 3)
```

---

#### [MODIFY] `lib/credits-system.ts`

Extend for hybrid credit model (Decision 10: daily counters for free, credit pool for pro).

```diff
+ // New credit types for study path
+ study_plans_generated: 1,    // Free tier: 1/day
+ topic_notes_generated: 3,    // Free tier: 3/day
+
+ // Pro tier: check credit_balance in profiles table instead of daily counters
+ export async function checkCreditPro(userId: string, cost: number): Promise<boolean>
+ export async function deductCreditPro(userId: string, cost: number): Promise<boolean>
```

---

#### [NEW] `app/api/study/generate-plan/route.ts`

SSE endpoint for plan generation. Following `nextjs-best-practices` skill (streaming patterns, `async-suspense-boundaries`).

```typescript
// POST — accepts GoalSetup payload
// Returns SSE stream with progress events:
//   extracting_topics (20%) → scoring_difficulty (40%) →
//   detecting_gaps (60%) → building_timeline (80%) → complete (100%)
// Credit check before starting (5 credits for full plan)
// On completion: returns planId + stats
```

---

#### [NEW] `app/api/study/reschedule/route.ts`

Rescheduling endpoint. Called by task completion (quiz <60%) and midnight cron.

---

#### [NEW] `app/api/study/plan/route.ts`

GET active plan, PATCH plan metadata (exam date change, archive).

---

#### [NEW] `app/api/study/tasks/route.ts` + `app/api/study/tasks/[taskId]/route.ts`

GET today's tasks. PATCH task completion (triggers SRS update + adaptive check).

```typescript
// PATCH triggers:
// 1. Update task status to 'completed'
// 2. If quiz: mapQuizScoreToSRSQuality → processReviewFeedback (Decision 19)
// 3. checkTopicCompletion → if 2/3 done, unlock next topic (Decision 14)
// 4. If quiz score < 60%: POST /api/study/reschedule (Decision 18)
// 5. Update study_plan_progress (streak, completion %, readiness score)
```

---

#### [NEW] `app/api/study/topics/[topicId]/notes/route.ts`

Lazy note generation + caching (Decision 6: pre-gen main topics, lazy subtopics).

---

#### [NEW] `app/api/cron/missed-sessions/route.ts`

Vercel Cron handler (Decision 12). Runs at midnight IST (18:30 UTC).

```typescript
// Secured with CRON_SECRET header
// Queries: study_plan_tasks WHERE scheduled_date = yesterday AND status = 'pending'
// For each affected plan: POST /api/study/reschedule with trigger = 'missed_session'
```

---

### Phase B — Core UX (Pages + Components) — ~6 hours

**Skills activated:** `frontend-design`, `vercel-react-best-practices`, `vercel-composition-patterns`, `react-patterns`, `tailwind-patterns`

---

#### [MODIFY] `app/onboarding/page.tsx`

Extend from 3 steps to 5 steps (Decision 16: no skip for Goal Setup).

```
Current flow:
  Step 1: About You (name, university)
  Step 2: Subjects
  Step 3: Exam Date → Preview Roadmap → Submit

New flow:
  Step 1: About You (name, university)          [unchanged]
  Step 2: Subjects                               [unchanged]
  Step 3: Goal Setup (exam name, exam date,      [NEW - replaces old step 3]
           target grade, daily study hours)
  Step 4: Upload Materials                       [NEW - with "Continue without" fallback]
  Step 5: AI Analysis (SSE loading screen)       [NEW - synchronous generation]
           → Redirect to /study-path/[planId]
```

**Design notes (from `frontend-design` skill):**
- Step 3: Live "Days remaining" counter, slider for daily hours (1-8h)
- Step 4: Reuse [FileUpload.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/FileUpload.tsx) component
- Step 5: Animated sequential checklist with SSE progress events
- Remove skip buttons from Steps 3-4 (Decision 16: mandatory)
- Progress bar: update `progressWidthClass` to handle 5 steps
- Reuse existing `inputClass` and `secondaryButtonClass` design tokens

**Performance (from `vercel-react-best-practices` skill):**
- `async-suspense-boundaries`: Wrap file upload in Suspense
- `bundle-dynamic-imports`: Lazy-load FileUpload component (heavy)
- `rerender-transitions`: Use `startTransition` for step changes

---

#### [MODIFY] `app/onboarding/RoadmapPreviewModal.tsx`

Replace mock roadmap with real AI-generated plan data when available. Keep mock as fallback when no materials uploaded.

---

#### [NEW] `app/study-path/[planId]/page.tsx`

Full plan view with 3 tabs (Decision 15: all 3 views).

**Component architecture (from `vercel-composition-patterns` skill):**

```
StudyPathPage (Server Component — fetches plan data)
├── StudyPathHeader (exam name, days left, readiness score)
├── ViewTabs (compound component with shared context)
│   ├── TimelineView (Gantt chart — recharts based)
│   ├── CalendarView (month grid with task dots)
│   └── TopicListView (Duolingo-style locked cards)
├── UpgradePlanBanner (shown when no materials linked)
└── ShareButton (links to /share page)
```

**Duolingo locking (Decision 8 + 13 + 14):**
- Topics rendered sequentially by `order_index`
- First incomplete topic = unlocked (all 4 task types available)
- Subsequent topics = locked (lock icon, disabled, muted colors)
- Completed topics = unlocked, green checkmark, accessible for review
- Each topic card shows "2 of 3 complete" progress indicator

**Gantt chart:**
- Use `recharts` (already installed — see [package.json](file:///Users/ninadhirani/Desktop/ai-project/package.json))
- Horizontal bars per topic, color-coded by difficulty
- Milestone markers as pins, mock test dates highlighted

---

#### [NEW] `app/study-path/[planId]/today/page.tsx`

Daily learning session. Wires existing [FlashcardModule.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/interactive/FlashcardModule.tsx) and [QuizModule.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/interactive/QuizModule.tsx).

```
DailySessionPage
├── ProgressHeader (today's date, tasks completed, streak flame 🔥)
├── TaskList (for each task in today's plan)
│   ├── LearnTask → renders AI notes (from /api/study/topics/[id]/notes)
│   ├── PracticeTask → FlashcardModule (existing component)
│   ├── QuizTask → QuizModule (existing, MCQ only — Decision 20)
│   └── ReviewTask → SRS-scheduled cards (from srs-engine)
└── SessionComplete (confetti, streak update, share prompt)
```

**Quiz integration (Decision 19 + 20):**
- MCQ only for v1 (no short-answer)
- On quiz completion: `mapQuizScoreToSRSQuality(score)` → `processReviewFeedback()`
- Score < 60% triggers reschedule

---

#### [NEW] `app/study-path/setup/page.tsx`

Standalone Goal Setup page for existing users (Decision 24). Same form as onboarding Steps 3-4, but accessible from dashboard CTA.

---

#### [NEW] `app/study-path/[planId]/upgrade/page.tsx`

Topic diff review UI (Decision 17). Shows when materials uploaded after fallback plan.

```
UpgradePage
├── DiffHeader ("3 new topics found from your materials")
├── DiffList
│   ├── AddedTopics (green, checkbox to include)
│   ├── ModifiedTopics (yellow, shows enrichment details)
│   └── RemovedTopics (red, checkbox to remove — completed topics locked)
├── TimelinePreview (before/after comparison)
└── ApplyButton → calls study-path-engine.applyTopicDiff()
```

---

#### [NEW] `app/dashboard/StudyPathWidget.tsx`

Dashboard widget (alongside [SRSWidgets.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/dashboard/SRSWidgets.tsx) and [PYQInsights.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/dashboard/PYQInsights.tsx)).

**Two states:**
1. **No active plan:** CTA card "🎯 Create your AI Study Plan" → links to `/study-path/setup` (Decision 24)
2. **Active plan:** Shows readiness score (circular progress), streak 🔥, completion %, today's task count, link to `/study-path/[planId]/today`

---

#### [MODIFY] `app/dashboard/page.tsx`

Add `<StudyPathWidget />` to the dashboard layout alongside existing widgets.

---

#### [MODIFY] `middleware.ts`

Add `/study-path` to protected paths. Add `/study-path/[planId]/share` auth gate (Decision 7: redirect unauthenticated users to login with `?next=` param).

---

### Phase C — Intelligence Loop (Adaptive) — ~3 hours

**Skills activated:** `ai-ml`, `nextjs-best-practices`, `systematic-debugging`

---

#### [MODIFY] `lib/profile-updater-v2.ts`

Connect weak area detection to study plan re-ranking (spec Section 7, row 5).

```typescript
// After extractAndUpdateProfile detects a new weak area:
// → Query active study plan for the user
// → If matching topic found: bump its priority_score by 0.15
// → Soft re-rank: move topic's next scheduled slot earlier
// → This is a "soft" change — no full reschedule, just priority adjustment
```

---

#### [MODIFY] `lib/central-intelligence.ts`

Add active study plan to context assembly (spec Section 3, sync point 3).

```typescript
// In assembleIntelligence():
// → Fetch active study plan (cached via intelligence-cache.ts)
// → Include in system prompt: "Student is currently studying: [topic name]"
// → Include readiness score and completion %
// → Chat AI references current study topic naturally
```

---

#### Wire midnight cron

- Create `vercel.json` cron configuration
- Test reschedule logic with mock missed sessions
- Verify streak reset logic (Decision 21)

---

### Phase D — Viral + Polish — ~4 hours

**Skills activated:** `vercel-react-view-transitions`, `deploy-to-vercel`, `frontend-design`, `e2e-testing`, `webapp-testing`

---

#### [NEW] `app/study-path/[planId]/share/page.tsx`

Share card page (Decision 7: auth-gated). Displays plan stats in a shareable format.

---

#### [NEW] `app/api/og/study-path/route.tsx`

Dynamic OG image generation using `@vercel/og` (Decision 23).

```typescript
// Edge Runtime image generator
// Input: planId query param
// Output: PNG image (1200x630) showing:
//   - Exam name, days remaining
//   - Topics covered count
//   - Readiness score (circular indicator)
//   - GradePath branding
// Served via OG meta tags on the share page
```

**New dependency:** `@vercel/og` (install via `npm install @vercel/og`)

---

#### View Transitions (from `vercel-react-view-transitions` skill)

Add smooth transitions to the study path flow:
- **Onboarding Step 3 → Step 4 → Step 5:** Slide transitions between goal setup steps
- **Topic unlock animation:** Scale-up + fade when Duolingo lock opens
- **Tab switching:** Fade between Timeline/Calendar/Topic views
- `default="none"` on all VTs to prevent cross-interference

---

#### Progress tracking UI

- Readiness Score: circular progress indicator (0-100%) on dashboard widget (Decision 22)
- Study Streak: flame icon 🔥 + day count (Decision 21)
- Completion %: horizontal progress bar per plan
- Topic mastery: normalized SRS ease_factor per topic card

---

#### E2E Tests (from `e2e-testing` + `webapp-testing` skills)

```bash
# Critical user journeys to test:
tests/
  study-path/
    onboarding-flow.spec.ts    # Steps 1-5, plan generation
    daily-session.spec.ts      # Task completion, quiz scoring
    plan-views.spec.ts         # Timeline, Calendar, Topic tabs
    rescheduling.spec.ts       # Missed session, poor quiz triggers
    upgrade-plan.spec.ts       # Material upload → topic diff
```

Using Playwright (from `webapp-testing` skill's `scripts/with_server.py` pattern):
```bash
python scripts/with_server.py --server "npm run dev" --port 3000 -- python tests/study-path/onboarding-flow.py
```

---

## Verification Plan

### Automated Tests

```bash
# Unit tests (vitest — already configured)
npm test -- lib/study-path-scheduler.test.ts
npm test -- lib/topic-extractor.test.ts
npm test -- lib/study-path-engine.test.ts
npm test -- lib/llm-provider.test.ts

# E2E tests (Playwright via webapp-testing skill)
python scripts/with_server.py --server "npm run dev" --port 3000 -- python tests/study-path/onboarding-flow.py

# Build check
npm run build
```

### Manual Verification

| Test | Expected Result |
|---|---|
| New user signup → onboarding | Goes through 5 steps, plan generated, redirects to study path |
| Complete 2/3 tasks on a topic | Next topic unlocks (Decision 14) |
| Quiz score < 60% | Topic moved to revision queue, next session has extra review |
| Skip a day, open app next morning | Plan silently rescheduled (Decision 18) |
| Upload materials after fallback plan | Topic diff UI shows additions/modifications (Decision 17) |
| Share button on study path | Auth-gated share card with OG image (Decisions 7, 23) |
| Dashboard with no plan | CTA card visible (Decision 24) |
| Streak: study 3 days, miss 1 | Streak resets to 0, flame icon gone (Decision 21) |

---

## File Summary

| Phase | New Files | Modified Files | Total |
|---|---|---|---|
| A — Foundation | 10 | 2 | 12 |
| B — Core UX | 6 | 4 | 10 |
| C — Intelligence | 0 | 2 | 2 |
| D — Polish | 3 | 0 | 3 |
| **Total** | **19** | **8** | **27** |

---

## Skills Usage Map

| Skill | Where Used |
|---|---|
| `database` | Migration design, indexes, RLS policies, partial unique constraints |
| `typescript-pro` | Type definitions, discriminated unions, Zod schemas for LLM output |
| `nextjs-best-practices` | SSE streaming, Suspense boundaries, parallel data fetching, Server Components |
| `ai-ml` | LLM provider abstraction, topic extraction prompts, RAG two-pass strategy |
| `frontend-design` | Study path visual identity, Gantt chart aesthetics, loading screen design |
| `vercel-react-best-practices` | 70 performance rules applied across all components |
| `vercel-composition-patterns` | Compound components (ViewTabs, DailySession), context providers |
| `react-patterns` | Hooks, composition, TypeScript component patterns |
| `tailwind-patterns` | Design tokens, responsive layouts, dark mode consistency |
| `vercel-react-view-transitions` | Onboarding flow animations, topic unlock effects, tab transitions |
| `deploy-to-vercel` | Vercel Cron setup, `@vercel/og` deployment |
| `webapp-testing` | Playwright E2E tests for critical user flows |
| `e2e-testing` | Test structure, CI/CD integration, visual regression |
| `systematic-debugging` | Debugging SSE, SRS integration, rescheduling edge cases |
