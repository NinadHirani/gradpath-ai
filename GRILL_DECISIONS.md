# AI Academic Strategist — Grill Session Decisions & Tasks

This document tracks all decisions made during our system grilling session and the resulting tasks.

## 📋 Decisions and Todo List

### 🔑 Authentication & Profiles (P0)
* **Decision 1:** Migrate user profiles from `user_profiles` (TEXT) to standard `profiles` (UUID) table with proper foreign keys to `auth.users(id)`.
* **Tasks:**
  - [ ] Update `supabase-schema.sql` to define and drop any redundant `user_profiles` tables.
  - [ ] Refactor `/api/auth/signup` and onboarding API routes to write to the `profiles` table.
  - [ ] Refactor onboarding client flow to match the new schema structure.
  - [ ] Update middleware session queries to lookup `profiles`.

### 🧠 User Memory & Fact Storage (P1)
* **Decision 2:** Unify all conversational facts, profile fields (name, university, degree, location, job, interests, etc.), and learning signals into the Supabase `profiles` table. Eliminate the local `user_profile.json` file and transient in-memory store.
* **Tasks:**
  - [ ] Modify the `profiles` table schema in database migrations to include fields for `name`, `university`, `degree`, `location`, `job`, `interests`, `skills`, `facts` (JSONB or TEXT[]), `weak_topics`, `strong_topics`, `learning_patterns`, and `preferences`.
  - [ ] Refactor `lib/user-profile-json.ts` to perform reads and writes against the Supabase `profiles` table instead of local filesystem/in-memory cache.
  - [ ] Refactor `lib/student-memory.ts` to sync with the unified `profiles` table.
  - [ ] Verify that `assembleIntelligence` retrieves these fields correctly from Supabase.

### ⚡ Performance & Caching (P2)
* **Decision 3:** Use the local in-process `Map` in `lib/intelligence-cache.ts` as a best-effort cache. Avoid adding external Redis/Upstash dependencies.
* **Tasks:**
  - [ ] Wrap all database fetches in `lib/central-intelligence.ts` with `cachedFetch` using `intelligence-cache.ts`.
  - [ ] Implement robust cache invalidation in `lib/user-profile-json.ts` (upon profile writes) and in `lib/study-path-engine.ts` (upon study plan updates).
  - [ ] Fetch the Space Repetition System (SRS) due reviews once per chat session, caching it in the session metadata instead of querying it per message.

### 🧭 Onboarding & Study Path Generation UX (P3)
* **Decision 4:** Perform study path generation synchronously during onboarding. Show an interactive, animated progress screen ("AI Analysis") using Server-Sent Events (SSE) to display progress before redirecting the user to the dashboard.
* **Tasks:**
  - [ ] Update `app/onboarding/page.tsx` to handle Step 3 Goal Setup and Step 4 Material Upload, showing a synchronous loader with animated progress steps before redirecting.
  - [ ] Refactor `/api/onboarding/complete` to generate and save the initial study path synchronously rather than fire-and-forget, returning the completed plan ID.

### 📅 Concurrent Study Plans
* **Decision 5:** Limit the study path generator to exactly **1 active plan per user** for v1.0 to keep the scheduling, UI widgets, and queries simple.
* **Tasks:**
  - [ ] Implement a constraint on `study_plans` (either DB index/trigger or API level checks) ensuring a user can only have one plan with `status = 'active'`.
  - [ ] In the UI, if a user attempts to generate a new plan while one is active, prompt them to archive the previous one first.

### 📝 Topic Note Generation Latency (Open Questions #5)
* **Decision 6:** Pre-generate notes for high-level main topics/units at plan creation time, while subtopics will be generated lazily on first access.
* **Tasks:**
  - [ ] Update `lib/study-path-engine.ts` to trigger notes generation for all top-level main topics/headings immediately after timeline creation.
  - [ ] Keep subtopic note generation lazy, triggered by `GET /api/study/topics/[topicId]/notes` when the student first opens them.

### 🔗 Share Card Accessibility (Open Questions #3)
* **Decision 7:** The share card page `/study-path/[planId]/share` will be gated behind authentication. If an unauthenticated user visits a shared path link, they must log in or sign up first before the roadmap is revealed to them.
* **Tasks:**
  - [ ] Add `/study-path/[planId]/share` to the protected routes list or handle redirects explicitly so that unauthenticated visitors are redirected to `/auth/login?next=/study-path/[planId]/share`.
  - [ ] Ensure that after successful login/signup, the user is redirected back to the shared plan view.

### 🎮 Locked Progression - Duolingo Model (Open Questions #4)
* **Decision 8:** Implement a sequential locked progression system (like Duolingo). The study path topics will be ordered, and only the current active topic (the first incomplete one) is unlocked. All subsequent topics remain locked until the current one is completed.
* **Tasks:**
  - [ ] Update `app/study-path/[planId]/page.tsx` and the topic view component to disable interaction and show a lock icon on all topics that come after the first incomplete topic.
  - [ ] When a topic's tasks (notes read, quiz submitted) are completed, update its status and dynamically unlock the next topic in `order_index`.
  - [ ] Ensure that completed topics remain unlocked and readable for review/revision.

### 🎯 PYQ Integration & Question Extraction (Open Questions #6)
* **Decision 9:** PYQ uploads will be strongly encouraged (but optional). If past papers are uploaded, the system will extract specific questions, their marks, and the exam years, mapping them directly to the corresponding study path topics.
* **Tasks:**
  - [ ] In the material upload UI, add a dedicated, prominent drop-zone for past exam papers.
  - [ ] Update the document processor to extract exam questions, marks, and years from uploaded past papers.
  - [ ] Map these questions to the corresponding `study_plan_topics` (e.g., store them in `study_plan_topic_notes` or a separate `pyq_mappings` table).
  - [ ] Display these specific past exam questions (showing year and marks) inside the "Learn" view of each unlocked topic.

### 💳 Credit System Architecture
* **Decision 10:** Use the existing **daily action counter** model for free-tier users, but introduce a **numeric credit pool** for Pro users.
* **Details:** Free users keep the daily counter pattern (e.g., `plans_generated: 1/day`, `notes_generated: 3/day`). Pro users get a monthly credit pool that carries over within the billing period, allowing burst usage (e.g., generating multiple plans in one sitting). This requires extending `lib/credits-system.ts` with a `CreditType` check against the user's subscription tier.
* **Tasks:**
  - [ ] Extend `lib/credits-system.ts` to support a dual model: daily counters for free, credit pool for pro.
  - [ ] Add `study_plans_generated` and `topic_notes_generated` to `DAILY_LIMITS` for the free tier.
  - [ ] Create a `pro_credits` table or add a `credit_balance` field to `profiles` for pro users.
  - [ ] Gate `/api/study/generate-plan` and `/api/study/topics/[topicId]/notes` behind the appropriate credit check.

### 🤖 LLM Provider Strategy
* **Decision 11:** Use **Groq as the primary LLM** with an **OpenAI GPT-4o fallback** chain for all new LLM calls (topic extraction, note generation).
* **Details:** The system tries Groq first (fast, cheap). If Groq rate-limits or returns an error, it falls back to OpenAI. This requires adding an OpenAI API key to `.env` and creating a small LLM abstraction layer. The existing `groq-key-manager.ts` handles Groq rotation; the fallback triggers only when all Groq keys are exhausted.
* **Tasks:**
  - [ ] Create `lib/llm-provider.ts` — an abstraction that tries Groq first, falls back to OpenAI.
  - [ ] Add `OPENAI_API_KEY` to `.env.example` and configure in deployment.
  - [ ] Use `llm-provider.ts` in `topic-extractor.ts` and note generation logic.

### ⏰ Missed Session Detection
* **Decision 12:** Use **Vercel Cron** for the midnight missed-session check.
* **Details:** A Vercel Cron job runs daily at midnight IST, querying all active plans for tasks with `scheduled_date = yesterday` and `status = 'pending'`. Affected tasks are passed to `/api/study/reschedule`. Vercel's free tier supports cron jobs.
* **Tasks:**
  - [ ] Create `app/api/cron/missed-sessions/route.ts` as a Vercel Cron handler.
  - [ ] Add the cron schedule to `vercel.json` (e.g., `"crons": [{ "path": "/api/cron/missed-sessions", "schedule": "30 18 * * *" }]` — midnight IST = 18:30 UTC).
  - [ ] Secure the cron endpoint with `CRON_SECRET` header validation.

### 🔓 Task Locking Granularity
* **Decision 13:** Locking is at the **topic level only**. All 4 task types (Learn, Practice, Quiz, Review) within an unlocked topic are available simultaneously.
* **Details:** Students have different study styles — some prefer quizzing first to identify gaps, others prefer reading first. Forcing a strict Learn→Practice→Quiz order within a topic is over-constraining. The Duolingo-style sequential lock applies only between topics.
* **Tasks:**
  - [ ] Ensure the topic view component renders all task types as interactive when the topic is unlocked.
  - [ ] No within-topic ordering enforcement in the API.

### ✅ Topic Completion Criteria
* **Decision 14:** A topic is marked complete when **any 2 of 3 task types** (Learn, Practice, Quiz) are completed.
* **Details:** This is a flexible middle ground — a student who reads notes and does the quiz (skipping flashcards) still progresses. A student who drills flashcards and passes the quiz (skipping notes) also progresses. The Review task type does not count toward topic completion (it's SRS-driven and recurring). This respects different study styles while ensuring meaningful engagement.
* **Tasks:**
  - [ ] Implement a `checkTopicCompletion(topicId)` function that counts completed task types and unlocks the next topic when count ≥ 2.
  - [ ] Trigger this check after every task completion PATCH.
  - [ ] Update the UI to show a "2 of 3 complete" progress indicator per topic.

### 📊 Study Plan View Modes
* **Decision 15:** Implement **all 3 view modes** for v1: Timeline (Gantt), Calendar, and Topic cards.
* **Details:** The full set of views is important for the premium feel of the product. The Gantt chart adds ~3-4 hours of frontend work but delivers a strong visual differentiator.
* **Tasks:**
  - [ ] Build Timeline/Gantt view component (horizontal bars per topic, milestone markers, color-coded by difficulty).
  - [ ] Build Calendar view component (month grid with daily task dots, click-to-expand).
  - [ ] Build Topic card list view (sorted by priority, showing mastery %, completion %, difficulty badge).
  - [ ] Implement tab switching between the 3 views.

### 🚪 Feature Entry Point
* **Decision 16:** Goal Setup is embedded as **new onboarding steps (Steps 3-4)** with **no skip option**. Every new user must set an exam goal before reaching the dashboard.
* **Details:** Material upload is required but has a smart fallback: if no materials are uploaded, the system generates a lighter plan using the LLM's general knowledge of the subject/exam name. The plan can be "upgraded" later when materials are uploaded. Existing users see a CTA card on the dashboard.
* **Tasks:**
  - [ ] Add Goal Setup (exam name, date, target grade, daily hours) as onboarding Step 3.
  - [ ] Add Material Upload as onboarding Step 4 with a "Continue without materials" option that triggers fallback plan generation.
  - [ ] Implement fallback plan generation in `study-path-engine.ts` that uses subject name + LLM general knowledge.

### 🔄 Plan Upgrade When Materials Uploaded Later
* **Decision 17:** When a student uploads materials after a fallback plan exists, show a **topic diff UI** letting the student choose which new topics to add/replace.
* **Details:** The system runs topic extraction on the new materials, diffs against existing plan topics (fuzzy name matching), and presents a review screen showing: new topics found, existing topics that can be enriched, and topics that may be removed. The student selects which changes to apply. Completed topics are never removed. This is the most complex option but provides the best UX.
* **Tasks:**
  - [ ] Create a topic diffing algorithm in `study-path-engine.ts` (fuzzy match old vs new topics).
  - [ ] Build a diff review UI at `/study-path/[planId]/upgrade` showing additions, modifications, and removals.
  - [ ] Implement selective merge logic that preserves completed topics and recalculates the timeline for accepted changes.
  - [ ] Add an "Upgrade Plan" entry point on the study path page (visible when no materials are linked).

### 🔇 Rescheduling Notification Style
* **Decision 18:** Rescheduling happens **silently server-side** with no notification to the student.
* **Details:** The student simply sees the updated plan the next time they open the app. No toast, no banner, no confirmation required. This is the simplest approach and avoids cluttering the UI with system messages. The rescheduling changes are typically small (redistribute 1-2 tasks) and students won't notice the difference.
* **Tasks:**
  - [ ] Ensure `/api/study/reschedule` updates task dates silently without creating any notification records.
  - [ ] The daily session view (`/today`) always reflects the latest schedule.

### 📈 Quiz-to-SRS Quality Mapping
* **Decision 19:** Quiz percentage scores are mapped to SM-2 quality ratings using a **graduated scale**: 0-40% → quality 1, 41-60% → quality 2, 61-75% → quality 3, 76-85% → quality 4, 86-100% → quality 5.
* **Details:** This gives the SRS engine nuanced input rather than binary pass/fail. A student scoring 45% will get a shorter review interval than one scoring 70%, which is the correct behavior.
* **Tasks:**
  - [ ] Create a `mapQuizScoreToSRSQuality(score: number): number` utility function.
  - [ ] Call `processReviewFeedback()` with the mapped quality after every quiz completion.

### 📝 Quiz Question Types for v1
* **Decision 20:** v1 includes **MCQ only**. Short-answer and exam-style long-form questions are deferred to v1.1.
* **Details:** AI grading of free-text responses is unreliable and expensive (extra LLM call per answer). MCQ auto-grading is deterministic and already implemented via `app/api/study/generate/route.ts`. Short-answer grading will be added in v1.1 with a simple rubric-matching approach.
* **Tasks:**
  - [ ] Ensure quiz generation prompts only produce MCQ questions for v1.
  - [ ] Document the v1.1 plan for short-answer question support.

### 🔥 Study Streak Mechanics
* **Decision 21:** Simple **streak counter with a visual flame icon**. No rewards, no penalties, no freeze tokens. Streak resets to 0 on a missed day.
* **Details:** The streak is a motivational visual indicator, not a gamification system. It shows consecutive days with ≥1 completed task. Breaking a streak has no consequence beyond the counter resetting. This avoids the anxiety and complexity of streak-protection mechanics.
* **Tasks:**
  - [ ] Track `current_streak` and `last_active_date` in `study_plan_progress`.
  - [ ] Update streak in the task completion handler: if `last_active_date === yesterday`, increment; if `last_active_date < yesterday`, reset to 1.
  - [ ] Display a flame icon + streak count on the dashboard widget and daily session page.

### 🎯 Predicted Grade Display
* **Decision 22:** Replace "Predicted Grade" with a **"Readiness Score" (0-100%)** to avoid implying an actual grade prediction.
* **Details:** The readiness score is calculated from weighted quiz scores but labeled as a self-assessment metric, not a grade guarantee. This avoids trust issues if the actual exam grade differs. The score shows progress over time (e.g., "Readiness: 72% → 85%") which is motivating without being misleading.
* **Tasks:**
  - [ ] Rename `predicted_grade` to `readiness_score` (INTEGER, 0-100) in the `study_plan_progress` table.
  - [ ] Calculate readiness as: weighted average of all quiz scores, adjusted by completion %.
  - [ ] Display as a circular progress indicator with percentage on the dashboard widget.

### 🔗 Share Card Image Rendering
* **Decision 23:** Use **`@vercel/og`** with Edge Runtime to generate dynamic OG images for share cards.
* **Details:** The share card at `/study-path/[planId]/share` renders a JSX template as a PNG image showing: exam name, days remaining, topics covered, and readiness score. This image is served via OG meta tags for WhatsApp/Instagram previews.
* **Tasks:**
  - [ ] Install `@vercel/og` package.
  - [ ] Create `app/api/og/study-path/route.tsx` as an Edge Runtime image generator.
  - [ ] Design a JSX template matching the app's design tokens for the share card.
  - [ ] Set OG meta tags on `/study-path/[planId]/share` pointing to the dynamic image URL.

### 👥 Existing User Discovery
* **Decision 24:** Show a prominent **"Create Study Plan" CTA card** on the dashboard for existing users who don't have an active plan.
* **Details:** The card appears in the dashboard widget area (alongside SRS and PYQ widgets) with a message like "🎯 NEW: Create your AI Study Plan" and a button linking to `/study-path/setup`. Non-disruptive, hard to miss, and avoids the friction of a forced redirect.
* **Tasks:**
  - [ ] In `StudyPathWidget.tsx`, check if the user has an active study plan; if not, render the CTA card.
  - [ ] Link the CTA to `/study-path/setup` (standalone entry point, same form as onboarding Steps 3-4).
  - [ ] Dismiss the CTA once the user creates a plan.





