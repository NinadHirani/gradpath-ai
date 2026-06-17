# Feature Specification: Goal-Based AI Study Path Generator

> **Product:** AI Academic Strategist  
> **Feature:** Goal-Based AI Study Path Generator  
> **Version:** 1.0  
> **Status:** Proposed  
> **Author:** Product Team  
> **Last Updated:** June 2026  
> **Integration Target:** Extends existing Onboarding Roadmap (`app/onboarding/`, `lib/roadmap-preview.ts`)

---

## Table of Contents

1. [Overview](#1-overview)
2. [User Story](#2-user-story)
3. [Integration with Existing Roadmap System](#3-integration-with-existing-roadmap-system)
4. [Inputs](#4-inputs)
5. [AI Processing Flow](#5-ai-processing-flow)
6. [Outputs](#6-outputs)
7. [Adaptive Learning Engine](#7-adaptive-learning-engine)
8. [UX Flow — Screen by Screen](#8-ux-flow--screen-by-screen)
9. [Viral Hook](#9-viral-hook)
10. [Success Metrics](#10-success-metrics)
11. [Technical Architecture](#11-technical-architecture)
12. [Database Schema](#12-database-schema)
13. [API Routes](#13-api-routes)
14. [Credit Cost Model](#14-credit-cost-model)
15. [Implementation Roadmap](#15-implementation-roadmap)
16. [Open Questions](#16-open-questions)

---

## 1. Overview

The Goal-Based AI Study Path Generator transforms AI Academic Strategist from a reactive study chat tool into a **proactive academic coach**. Instead of waiting for the student to ask questions, the system ingests their study materials, understands their exam deadline and target grade, and produces a fully personalized, day-by-day study roadmap that auto-adjusts as life happens.

This feature is designed to deliver on the core product promise:

> *"Tell GradePath your exam date and target grade. Upload your materials. Get a complete AI-powered study system instantly."*

### How It Fits the Current Codebase

The existing codebase already has nearly all the necessary infrastructure:

| Existing Asset | Role in This Feature |
|---|---|
| `lib/roadmap-preview.ts` | Replaced/upgraded by real AI-generated roadmap |
| `app/onboarding/RoadmapPreviewModal.tsx` | Extended into the full Goal Setup → Study Path flow |
| `lib/rag.ts` + `lib/embeddings.ts` | Power topic extraction from uploaded materials |
| `app/api/documents/upload/route.ts` | Reused for material uploads in this flow |
| `app/api/study/generate/route.ts` | Generates flashcards and quizzes (already works) |
| `lib/srs-engine.ts` | Drives spaced repetition scheduling inside the study plan |
| `lib/credits-system.ts` | Gates plan generation behind credit limits |
| `lib/central-intelligence.ts` | Injects student context into plan generation prompts |

The key addition this feature makes is a **Study Path Generation Engine** — a new lib module that sits between the RAG pipeline and the SRS engine, orchestrating everything into a structured, date-aware plan.

---

## 2. User Story

> **As a student**, I want to upload my study materials, specify my exam date and target grade, so that GradePath can create a personalized study roadmap that maximizes my chances of achieving my goal.

### Acceptance Criteria

- A student with zero prior usage can go from signup → complete study plan in under 3 minutes.
- The generated plan accounts for the number of days remaining, daily study hours available, and detected topic difficulty.
- The plan auto-reschedules if the student misses a session or performs poorly on a quiz.
- All generated content (notes, flashcards, quizzes) is derived from the student's own uploaded materials, not generic internet content.
- The feature respects the credit system: plan generation costs credits, daily task access does not.

---

## 3. Integration with Existing Roadmap System

### Current State

`lib/roadmap-preview.ts` returns mock roadmap data (`MOCK_ROADMAPS`) for a hardcoded set of GTU subjects. The `RoadmapPreviewModal` in onboarding uses this to give a preview during signup.

### Proposed Integration

The new Goal-Based Study Path Generator **extends** the onboarding flow rather than replacing it:

```
Onboarding Step 3 (current: "Your dashboard is ready")
  ↓
NEW: Goal Setup screen (exam date + target grade + study hours)
  ↓
NEW: Upload Materials screen (optional at onboarding, mandatory for full plan)
  ↓
ENHANCED: RoadmapPreviewModal → replaced by real AI-generated roadmap
  ↓
Dashboard: Study Path widget appears alongside existing SRS/PYQ widgets
```

The `generateRoadmapPreview()` function in `lib/roadmap-preview.ts` will be replaced with a call to the new `lib/study-path-engine.ts`. The mock data remains as a fallback when no materials are uploaded.

### Synchronization Points

The Study Path Generator stays in sync with existing features through these shared data structures:

- **SRS Engine:** Each topic in the generated plan creates an SRS item. When the SRS engine schedules a review, it surfaces inside the daily task list automatically.
- **PYQ Analysis:** If the student has uploaded past papers, the PYQ pattern analysis (`lib/pyq-visualization.ts`) feeds topic frequency weights into the study plan prioritization.
- **Central Intelligence:** `lib/central-intelligence.ts` reads the active study plan as part of its context assembly, so the chat AI always knows what the student is currently studying and can reference it naturally.
- **Profile Updater:** When `lib/profile-updater-v2.ts` detects weak areas from chat conversations, those weaknesses trigger a soft re-rank of the study plan's upcoming topics.

---

## 4. Inputs

### 4.1 Required Inputs

| Field | Type | Validation | Source |
|---|---|---|---|
| `examName` | `string` | Non-empty, max 100 chars | Goal Setup form |
| `examDate` | `date` | Must be in the future, max 365 days | Goal Setup form |
| `targetGrade` | `string` | One of: `A+`, `A`, `B+`, `B`, `C`, `Pass`, or custom score (e.g., `85/100`) | Goal Setup form |
| `studyMaterials` | `File[]` | PDF, DOCX, TXT, MD — max 10MB each, max 5 files | Upload screen |

### 4.2 Optional Inputs

| Field | Type | Default | Notes |
|---|---|---|---|
| `dailyStudyHours` | `number` | `2` | Used for timeline calculation |
| `currentConfidenceLevel` | `low \| medium \| high` | `medium` | Influences topic ordering |
| `strongTopics` | `string[]` | `[]` | Pre-marked topics to deprioritize |
| `weakTopics` | `string[]` | `[]` | Pre-marked topics to fast-track |
| `preferredLearningStyle` | `visual \| reading \| practice-first` | `reading` | Influences task type ordering |

### 4.3 Inferred Inputs (from Existing Profile)

The system automatically pulls these from `lib/central-intelligence.ts` without asking the student again:

- `weakAreas` from `user_profiles`
- `strongAreas` from `user_profiles`
- PYQ topic frequencies from `lib/pyq-visualization.ts` (if past papers exist)
- Previous SRS performance from `lib/srs-engine.ts`

---

## 5. AI Processing Flow

When the student submits the Goal Setup and uploads materials, the following pipeline executes. This is a new orchestration layer built on top of existing infrastructure.

### Step 1 — Document Ingestion

Reuses `app/api/documents/upload/route.ts` and `lib/rag.ts` exactly as-is. Each uploaded file is:
1. Validated (`validateFile()` from `lib/document-processor.ts`)
2. Chunked (`splitByParagraphs()` from `lib/text-chunker.ts`)
3. Embedded (`generateEmbeddings()` from `lib/embeddings.ts`)
4. Stored in `document_chunks` table with `pgvector`

No changes to the existing upload pipeline are needed.

### Step 2 — Topic Extraction

After chunking, the AI performs a dedicated topic extraction pass:

**Prompt (sent to Groq `llama-3.3-70b-versatile`):**

```
Given the following study material, extract all distinct academic topics.
For each topic provide:
- Topic name (concise, exam-ready)
- Parent unit or chapter (if determinable)
- Estimated difficulty: easy | medium | hard
- Estimated study time in hours
- Key subtopics (max 5)

Return ONLY valid JSON. No markdown.
Format: { "topics": [{ "name": "", "unit": "", "difficulty": "", "estimatedHours": 0, "subtopics": [] }] }
```

This runs once per document and results are cached in a new `study_plan_topics` table.

### Step 3 — Difficulty & Effort Estimation

Each topic receives a composite difficulty score:

```
difficultyScore = (
  0.4 × aiDifficultyRating        // From Step 2 (0=easy, 1=medium, 2=hard)
  + 0.3 × weakAreaPenalty          // +1 if topic matches student's weak_areas
  + 0.2 × pyqFrequencyBonus        // Normalized PYQ frequency (0-1)
  - 0.1 × strongAreaDiscount       // -1 if topic matches student's strong_areas
)
```

`estimatedHours` is adjusted based on `currentConfidenceLevel`:

| Confidence | Multiplier |
|---|---|
| `high` | × 0.7 |
| `medium` | × 1.0 |
| `low` | × 1.4 |

### Step 4 — Knowledge Gap Detection

The system queries the existing `user_profiles.weak_areas` and SRS history for each extracted topic name (fuzzy string match). Topics that:

- Appear in `weak_areas` → flagged `gap: true`
- Have SRS `ease_factor < 2.0` → flagged `gap: true`
- Match PYQ high-frequency topics not yet studied → flagged `gap: true, highPriority: true`

### Step 5 — Topic Prioritization

Topics are sorted by a priority score:

```
priorityScore = (
  pyqFrequency × 0.35      // Exam papers test this often
  + difficultyScore × 0.25  // Hard topics need more lead time
  + gapFlag × 0.25          // Known weaknesses first
  + examProximityWeight      // Topics that compound on each other get earlier slots
)
```

High-priority topics are placed in the first 40% of the timeline. Revision and mock tests occupy the last 20%.

### Step 6 — Timeline Construction

```
totalStudyHours = sum(adjustedEstimatedHours for all topics)
daysAvailable   = examDate - today (in days)
dailyCapacity   = dailyStudyHours × 0.85  // 15% buffer for overruns
totalCapacity   = dailyCapacity × daysAvailable

if totalStudyHours > totalCapacity:
  → Trim low-priority topics, flag them as "optional stretch goals"
  → Notify student of coverage gap

Timeline structure:
  - Days 1 to 70%: Topic learning (prioritized order)
  - Days 70% to 85%: Revision of all topics
  - Days 85% to 95%: Mock tests
  - Days 95% to 100%: Light review of flagged weak areas only
```

---

## 6. Outputs

### 6.1 Personalized Study Plan

Stored in a new `study_plans` table. Exposed via the Study Path dashboard widget.

**Daily Task Structure:**

Each day has up to 4 task slots based on `dailyStudyHours`:

| Task Type | Duration | Description |
|---|---|---|
| `learn` | 40–60 min | Read AI-generated notes + key concepts for the topic |
| `practice` | 20–30 min | Flashcard drill (from `app/api/study/generate/route.ts`) |
| `quiz` | 15–20 min | 5-question MCQ quiz (from same route) |
| `review` | 10–15 min | SRS-scheduled revision of previous topics |

**Weekly Milestones:**

Auto-generated at the end of each 7-day block:

```json
{
  "week": 2,
  "milestone": "Complete Unit 2: SQL & Queries",
  "checkItems": ["JOINs", "Aggregate functions", "Subqueries"],
  "mockTestRequired": false
}
```

**Revision Days:** Inserted automatically every 5th day. SRS engine controls which topics surface.

**Mock Test Schedule:** Full-syllabus mock tests at day 70%, 85%, and 95% of timeline.

### 6.2 AI Notes (Per Topic)

Generated on-demand when the student opens a topic, using RAG retrieval from their own materials.

Structure:
- **Summary** (2–3 paragraphs from the uploaded document)
- **Key Concepts** (bullet list, max 8)
- **Important Formulas** (LaTeX-rendered where applicable)
- **Common Mistakes** (pulled from PYQ wrong-answer patterns if available)
- **Quick Revision Checklist**

### 6.3 Flashcards

Auto-generated by `app/api/study/generate/route.ts` (already works). Each topic gets 10 flashcards on first open. Flashcard performance feeds back into SRS scheduling.

### 6.4 Quizzes

Generated by `app/api/study/generate/route.ts` (already works). Three question types:

- **MCQ** — 5 questions per topic, 4 options, explanation per answer
- **Short-answer** — 3 open-ended questions per topic (graded by AI)
- **Exam-style** — 1 long-form question matching the student's exam format

Quiz scores are stored in `study_plan_progress` and influence adaptive rescheduling.

### 6.5 Progress Tracking

Displayed in a new `StudyPathWidget` on the dashboard (alongside existing `SRSWidgets` and `PYQInsights`):

| Metric | How Calculated |
|---|---|
| Completion % | Tasks completed / total tasks |
| Topic Mastery | SRS ease_factor normalized to 0–100% |
| Predicted Grade | Weighted average of quiz scores mapped to grade scale |
| Remaining Workload | Uncompleted estimated hours |
| Study Streak | Consecutive days with ≥1 completed task |

---

## 7. Adaptive Learning Engine

### Trigger Conditions and Responses

| Trigger | Detection | Response |
|---|---|---|
| **Missed session** | No task completed by 11:59 PM | Reschedule missed tasks across next 2 days, compress if needed |
| **Poor quiz score** (< 60%) | Quiz result stored | Move topic to revision queue, add an extra practice session |
| **Strong quiz score** (> 85%) | Quiz result stored | Reduce scheduled revision for this topic by 1 cycle |
| **Early completion** | All tasks done before 3 PM | Suggest optional stretch topics or advance next day's content |
| **Weak area detected by chat** | `profile-updater-v2.ts` fires | Soft re-rank: elevate topic's next scheduled slot |
| **Exam date changed** | Student updates exam date | Full timeline recalculation, keeping completed items locked |

### Rescheduling Algorithm

```typescript
function reschedule(plan: StudyPlan, trigger: RescheduleTrigger): StudyPlan {
  const remaining = plan.tasks.filter(t => !t.completed);
  const daysLeft = daysBetween(today(), plan.examDate);
  const dailyCap = plan.dailyStudyHours * 0.85;

  if (trigger === 'missed_session') {
    // Redistribute missed tasks evenly across next 2 available days
    // Preserve mock test and milestone dates (hard anchors)
  }

  if (trigger === 'poor_quiz') {
    // Insert a review task for the failed topic tomorrow
    // Push back the least-priority uncompleted topic by 1 day
  }

  if (trigger === 'early_completion') {
    // Unlock next day's first task as a bonus task today
    // Do NOT reschedule — just surface the option
  }

  // Hard constraint: mock tests and revision days cannot be pushed past their window
  // Soft constraint: daily task count should not exceed dailyStudyHours × 1.2
}
```

The rescheduling runs server-side via a new API route (`/api/study/reschedule`) called after every quiz submission and each midnight cron job.

---

## 8. UX Flow — Screen by Screen

### Screen 1 — Goal Setup

**Route:** `/study-path/setup` (or integrated into onboarding Step 3)

**Fields:**

```
Exam Name          [text input]          e.g. "DBMS End Semester"
Exam Date          [date picker]         must be in the future
Target Grade       [dropdown]            A+ / A / B+ / B / C / Pass / Custom
Daily Study Hours  [slider: 1–8h]        default: 2h
```

**Notes for Designers:**
- Show a live "Days remaining" counter that updates as the date is picked.
- Show a soft warning if `daysRemaining × dailyHours < estimatedTotalHours` (calculated after material upload).
- This screen reuses the design tokens from `lib/design-system.ts` and the `inputClass` pattern from `app/onboarding/page.tsx`.

---

### Screen 2 — Upload Materials

**Route:** Inline step after Goal Setup

**Behavior:**
- Drag-and-drop interface, reusing `app/components/FileUpload.tsx`.
- Accept: PDF, DOCX, TXT, MD — max 10MB each, max 5 files.
- Show per-file upload progress (already available via `UploadedDocument.progress` in `lib/types.ts`).
- Upload calls `POST /api/documents/upload` (existing route, no changes needed).
- Materials are linked to the study plan via `study_plan_id` in `document_metadata`.
- "Skip for now" allowed — plan generates from onboarding subject list as fallback (mirrors current `roadmap-preview.ts` behavior).

---

### Screen 3 — AI Analysis

**Route:** Fullscreen loading state while processing

**Loading Screen Shows (animated, sequential):**

```
✓ Reading your materials...          (document processing)
✓ Extracting topics...               (topic extraction LLM call)
✓ Analysing difficulty levels...     (difficulty scoring)
✓ Detecting knowledge gaps...        (profile comparison)
✓ Building your timeline...          (plan construction)
→ Your study path is ready.
```

Each step updates via server-sent events (SSE) from a new `POST /api/study/generate-plan` route. This matches the streaming pattern already planned in PLAN.md P5.5.

**Stats shown after completion:**

```
📚  14 topics found
⏱️  Estimated 42 hours total
📅  3 hours/day needed
🎯  Achievable: A grade predicted
```

---

### Screen 4 — Generated Study Path

**Route:** `/study-path/[planId]`

Three view modes (tab-switched):

**Timeline View** — Horizontal Gantt-style chart. Each row is a topic. Bars show the start and end dates. Milestone markers and mock test dates as pins. Color-coded by difficulty.

**Calendar View** — Month grid. Each day shows task count and a color dot (green = on track, yellow = behind, red = missed). Click a day to see that day's tasks.

**Topic View** — Card list of all topics, sorted by priority. Each card shows: topic name, unit, difficulty badge, estimated hours, completion %, mastery score from SRS.

---

### Screen 5 — Daily Learning Session

**Route:** `/study-path/[planId]/today`

For each task in today's plan, the student moves through four modes:

| Mode | What Happens |
|---|---|
| **Learn** | AI notes rendered from RAG retrieval of their uploaded materials. Key concepts highlighted. Formulas rendered. |
| **Practice** | Flashcard deck (10 cards). Swipe right = know it, left = review again. Performance updates SRS. |
| **Quiz** | 5 MCQs. Instant feedback per question. Final score triggers adaptive rescheduling if < 60%. |
| **Review** | SRS-scheduled cards from previous topics. Duration: 10–15 min. Skippable with a warning. |

The `FlashcardModule` and `QuizModule` components (`app/components/interactive/`) are already built and can be wired directly to this screen.

---

## 9. Viral Hook

The feature is designed to be inherently shareable. The key activation moment is the moment Screen 3 completes — the student sees a beautiful, personalized roadmap built from *their own materials* in under 60 seconds.

**The Core Promise:**

> *"Tell GradePath your exam date and target grade. Upload your materials. Get a complete AI-powered study system instantly."*

**In-product shareable moments:**

- **After plan generation:** A share card (`/study-path/[planId]/share`) shows: exam name, days until exam, topics covered, predicted grade. Shareable as an image on WhatsApp/Instagram.
- **After completing a week:** A "Week Complete" card with streak count and mastery % — shareable via the same route.
- **After a mock test:** Shows predicted grade vs target grade. One-tap share to WhatsApp study groups.

**Word-of-mouth driver:** The "built from your own materials" angle is the differentiator from generic AI tutors. Encourage students to tell friends: *"It read my professor's notes, not random internet stuff."*

---

## 10. Success Metrics

### Primary KPIs

| Metric | Definition | Target (30 days post-launch) |
|---|---|---|
| Plan Activation Rate | Users who complete Goal Setup + upload ≥1 file | > 40% of new signups |
| Plan Completion Rate | Users who complete ≥ 70% of scheduled tasks by exam date | > 25% |
| Daily Active Learners | Users who complete ≥1 task in the study path on a given day | > 60% of plan holders |

### Secondary KPIs

| Metric | Definition |
|---|---|
| Quiz Completion Rate | % of scheduled quizzes completed (not skipped) |
| Adaptive Trigger Rate | % of plans that trigger at least one reschedule (healthy signal: 30–50%) |
| Grade Improvement | Self-reported grade vs. predicted grade at plan creation (survey, n=50+) |
| Study Streak | Average streak length for active users |
| Retention Rate | % of plan holders still active 14 days after plan creation |

### Credit Consumption Metrics (feeds into P8 Monetization)

- Plan generation cost per user (credits)
- Daily task generation cost per user
- Conversion rate: free → pro for users who hit plan generation credit limit

---

## 11. Technical Architecture

### New Modules

```
lib/
  study-path-engine.ts        # Core orchestrator — replaces roadmap-preview.ts
  study-path-scheduler.ts     # Timeline construction + adaptive rescheduling
  topic-extractor.ts          # LLM prompt for topic extraction from RAG chunks

app/api/
  study/
    generate-plan/route.ts    # Main SSE endpoint for plan generation
    reschedule/route.ts       # Triggered by quiz results + midnight cron
    plan/route.ts             # GET active plan, PATCH plan metadata
    tasks/route.ts            # GET today's tasks, POST task completion

app/
  study-path/
    setup/page.tsx            # Screen 1: Goal Setup
    [planId]/page.tsx         # Screen 4: Full Plan View
    [planId]/today/page.tsx   # Screen 5: Daily Session
    [planId]/share/page.tsx   # Share card (viral hook)

app/dashboard/
  StudyPathWidget.tsx         # New widget alongside SRSWidgets + PYQInsights
```

### Data Flow

```
User uploads materials
  → /api/documents/upload (existing)
  → RAG pipeline stores chunks in document_chunks (existing)

User submits Goal Setup
  → /api/study/generate-plan (new, SSE)
    → topic-extractor.ts (new LLM call)
    → study-path-scheduler.ts (new, uses srs-engine + pyq data)
    → Stores plan in study_plans + study_plan_tasks tables (new)
    → Streams progress events back to Screen 3

Student opens Daily Session
  → /api/study/tasks (new)
  → /api/study/generate (existing — flashcards + quizzes)
  → Task completion → /api/study/tasks PATCH (new)
    → Triggers srs-engine processReviewFeedback (existing)
    → If quiz score < 60%: POST /api/study/reschedule (new)

Midnight cron (Vercel cron or Supabase pg_cron)
  → Check all plans for missed sessions
  → POST /api/study/reschedule for affected plans
```

### RAG Integration Detail

The `generate-plan` route uses a **two-pass RAG strategy**:

1. **Pass 1 — Topic extraction:** Retrieve top 20 chunks from all uploaded materials using a broad query ("main topics and chapters"). Feed to `topic-extractor.ts` LLM prompt.
2. **Pass 2 — Per-topic notes:** When a student opens a topic's Learn view, retrieve top 5 chunks matching that topic name. Feed to a note-generation prompt.

This avoids generating all notes upfront (expensive) and instead generates them lazily on first access and caches them in `study_plan_topic_notes`.

---

## 12. Database Schema

```sql
-- Core plan
CREATE TABLE study_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES auth.users NOT NULL,
  exam_name       TEXT NOT NULL,
  exam_date       DATE NOT NULL,
  target_grade    TEXT NOT NULL,
  daily_hours     DECIMAL(3,1) DEFAULT 2.0,
  confidence      TEXT DEFAULT 'medium',   -- low | medium | high
  status          TEXT DEFAULT 'active',   -- active | completed | paused
  predicted_grade TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Extracted topics
CREATE TABLE study_plan_topics (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id          UUID REFERENCES study_plans ON DELETE CASCADE,
  document_id      UUID REFERENCES document_metadata,  -- null if from onboarding subjects
  name             TEXT NOT NULL,
  unit             TEXT,
  difficulty       TEXT,                 -- easy | medium | hard
  estimated_hours  DECIMAL(4,1),
  priority_score   DECIMAL(5,3),
  is_gap           BOOLEAN DEFAULT FALSE,
  subtopics        JSONB DEFAULT '[]',
  order_index      INTEGER
);

-- Daily tasks
CREATE TABLE study_plan_tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id         UUID REFERENCES study_plans ON DELETE CASCADE,
  topic_id        UUID REFERENCES study_plan_topics,
  scheduled_date  DATE NOT NULL,
  task_type       TEXT NOT NULL,     -- learn | practice | quiz | review | mock_test
  status          TEXT DEFAULT 'pending',  -- pending | completed | skipped | rescheduled
  duration_min    INTEGER,
  quiz_score      INTEGER,           -- null until quiz completed
  completed_at    TIMESTAMPTZ,
  rescheduled_from DATE              -- original date if rescheduled
);

-- Cached AI notes per topic (lazy-generated)
CREATE TABLE study_plan_topic_notes (
  topic_id       UUID PRIMARY KEY REFERENCES study_plan_topics ON DELETE CASCADE,
  summary        TEXT,
  key_concepts   JSONB DEFAULT '[]',
  formulas       JSONB DEFAULT '[]',
  common_mistakes JSONB DEFAULT '[]',
  generated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Progress snapshot (updated after each task completion)
CREATE TABLE study_plan_progress (
  plan_id           UUID PRIMARY KEY REFERENCES study_plans ON DELETE CASCADE,
  completion_pct    DECIMAL(5,2) DEFAULT 0,
  avg_quiz_score    DECIMAL(5,2),
  predicted_grade   TEXT,
  remaining_hours   DECIMAL(6,1),
  current_streak    INTEGER DEFAULT 0,
  last_active_date  DATE,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_topic_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own plans" ON study_plans
  FOR ALL USING (auth.uid() = user_id);

-- (Apply equivalent policies to child tables via plan_id join)
```

---

## 13. API Routes

### `POST /api/study/generate-plan`

Generates a complete study plan. Returns a Server-Sent Events stream.

**Request:**
```json
{
  "examName": "DBMS End Semester",
  "examDate": "2026-11-15",
  "targetGrade": "A",
  "dailyHours": 3,
  "confidence": "medium",
  "documentIds": ["uuid-1", "uuid-2"],
  "weakTopics": ["Normalization"],
  "strongTopics": ["SQL basics"]
}
```

**SSE Events emitted:**
```
data: {"step": "extracting_topics", "progress": 20}
data: {"step": "scoring_difficulty", "progress": 40}
data: {"step": "detecting_gaps", "progress": 60}
data: {"step": "building_timeline", "progress": 80}
data: {"step": "complete", "planId": "uuid", "stats": {"topics": 14, "estimatedHours": 42}}
```

**Credit cost:** 5 credits (from `credits-system.ts`)

---

### `GET /api/study/plan?planId=uuid`

Returns the full plan with topics and weekly milestones.

---

### `GET /api/study/tasks?planId=uuid&date=2026-11-01`

Returns all tasks for a given date with topic details.

---

### `PATCH /api/study/tasks/[taskId]`

Marks a task complete. Triggers SRS update + adaptive check.

**Request:**
```json
{
  "status": "completed",
  "quizScore": 72
}
```

---

### `POST /api/study/reschedule`

Re-runs the scheduler for a plan. Called by task completion (if quiz < 60%) or midnight cron.

**Request:**
```json
{
  "planId": "uuid",
  "trigger": "poor_quiz | missed_session | early_completion | exam_date_changed"
}
```

---

### `GET /api/study/topics/[topicId]/notes`

Returns AI notes for a topic. Generates and caches on first call (lazy generation).

---

## 14. Credit Cost Model

Aligns with the existing `credits-system.ts` structure:

| Action | Credit Cost | Tier |
|---|---|---|
| Generate full study plan | 5 credits | Free: 1/day, Pro: 5/day |
| Regenerate / update plan | 3 credits | Free: 1/day, Pro: 5/day |
| Generate topic notes (first time) | 1 credit | Free: 3/day, Pro: 20/day |
| Generate flashcard deck | 1 credit | Free: 5/day, Pro: unlimited |
| Generate quiz | 1 credit | Free: 5/day, Pro: unlimited |
| Daily task access | 0 credits | Both tiers |
| Progress tracking | 0 credits | Both tiers |

---

## 15. Implementation Roadmap

This feature slots into the existing PLAN.md priority order as **P3.5** — after Auth (P0), Memory Injection (P1), Performance (P2), and Onboarding basics (P3), but before cleanup and deployment.

### Phase A — Foundation (~4 hours)
*Prerequisite: P0 Auth must be complete.*

- [ ] Create `study_plans`, `study_plan_topics`, `study_plan_tasks`, `study_plan_topic_notes`, `study_plan_progress` tables with RLS policies
- [ ] Create `lib/topic-extractor.ts` — LLM prompt + JSON parser for topic extraction
- [ ] Create `lib/study-path-scheduler.ts` — Timeline builder using `daysAvailable`, `dailyHours`, `priorityScore`
- [ ] Create `lib/study-path-engine.ts` — Orchestrator that wires RAG → topic extraction → scheduling → DB save
- [ ] Create `POST /api/study/generate-plan` with SSE streaming

### Phase B — Core UX (~5 hours)

- [ ] Build `app/study-path/setup/page.tsx` — Goal Setup form (reuse `inputClass`, `secondaryButtonClass` from onboarding)
- [ ] Integrate Goal Setup as Step 3 of onboarding flow — replace "Your dashboard is ready" redirect
- [ ] Replace `generateRoadmapPreview()` in `RoadmapPreviewModal.tsx` with real plan data when available
- [ ] Build `app/study-path/[planId]/page.tsx` — Full plan view with Timeline / Calendar / Topic tabs
- [ ] Build `app/study-path/[planId]/today/page.tsx` — Daily session using existing `FlashcardModule` and `QuizModule`
- [ ] Build `StudyPathWidget.tsx` for dashboard (alongside `SRSWidgets`)

### Phase C — Intelligence Loop (~3 hours)

- [ ] Wire `POST /api/study/reschedule` with the 3 trigger conditions
- [ ] Set up midnight cron (Vercel Cron or Supabase pg_cron) to check for missed sessions
- [ ] Connect `profile-updater-v2.ts` weak area detection to trigger soft re-rank of upcoming tasks
- [ ] Wire `GET /api/study/topics/[topicId]/notes` with lazy generation + caching

### Phase D — Viral + Polish (~2 hours)

- [ ] Build `app/study-path/[planId]/share/page.tsx` — shareable stats card (OG image compatible)
- [ ] Add progress tracking UI to `study-path/[planId]` — completion %, mastery, predicted grade
- [ ] Credit gating: call `credits-system.ts` before plan generation

**Total estimated time: ~14 hours** (not including P0 Auth which is a separate prerequisite)

---

## 16. Open Questions

| # | Question | Owner | Priority |
|---|---|---|---|
| 1 | Should study plans be limited to 1 active plan per user (simpler) or allow multiple concurrent plans for different exams? | Product | High |
| 2 | The midnight reschedule cron requires either Vercel Cron (Pro plan) or Supabase pg_cron. Which is available? | Engineering | High |
| 3 | Should the share card at `/study-path/[planId]/share` be publicly accessible (no auth) for viral sharing, or private? | Product | Medium |
| 4 | Should students be able to manually reorder topics in the generated plan? This adds UX complexity but increases buy-in. | Product | Medium |
| 5 | The lazy note generation (on first topic open) adds ~2-3s latency. Should we pre-generate notes for the first 3 topics at plan creation time? | Engineering | Low |
| 6 | PYQ integration: if no past papers uploaded, the `pyqFrequency` weight is 0. Should we prompt users to upload PYQs alongside study materials? | Product | Low |

---

## 17. Resolved Design Decisions

### 17.1 Onboarding Study Path Generation UX
* **Decision:** Study path generation will be performed **synchronously** during the onboarding flow. 
* **Details:** Users will see an interactive, animated progress screen ("AI Analysis") that updates via Server-Sent Events (SSE) as the LLM extracts topics, analyzes difficulty, and builds the timeline. Once complete, they will be redirected to their populated study path. This ensures a high-quality "Aha!" moment and avoids empty dashboards or partial background loading states.

### 17.2 Active Study Plans Limit
* **Decision:** Users are limited to exactly **1 active study plan** at a time for v1.0.
* **Details:** Implementing a single active plan avoids complicated multi-timeline rescheduling logic and keeps dashboard queries highly performant. If a user attempts to generate a new plan while they already have one running, they must explicitly archive or complete the existing one.

### 17.3 Study Note Generation Pacing
* **Decision:** Pre-generate study notes for high-level headings/main topics during plan creation; generate notes for individual subtopics lazily.
* **Details:** To eliminate initial friction and latency when a student first explores their generated study plan, notes for the main unit headings and topics will be pre-generated immediately during the onboarding/generation loading phase. Finer-grained subtopics will load lazily (displaying a premium loading skeleton) only when the student selects them to study.

### 17.4 Gated Share Card Access
* **Decision:** The share card link `/study-path/[planId]/share` will be gated behind authentication.
* **Details:** If a non-logged-in user visits a shared study path link, they will be redirected to the sign-in/sign-up screen with a redirect parameter pointing back to the shared plan. Once they log in or create an account, they are redirected back to view the shared study path. This converts viral traffic directly into new active users.

### 17.5 Duolingo-style Locked Progression
* **Decision:** Implement a gamified, sequential locked progression system (similar to Duolingo).
* **Details:** To keep the student focused and prevent cognitive overload, the roadmap topics will be sequenced. Only the first incomplete topic (the active topic) is unlocked and interactive. All subsequent topics in the list are rendered in a locked state (visual lock icon, disabled interactions). Once the active topic's tasks (e.g. read notes, complete practice, pass quiz) are checked off, the next topic dynamically unlocks. Already completed topics remain unlocked and readable for review/revision.

### 17.6 Optional PYQ Integration with Question Mapping
* **Decision:** PYQ past paper uploads are optional but strongly encouraged via a dedicated upload zone.
* **Details:** If a user uploads past exam papers, the document processor will extract specific questions, their associated marks, and the exam year. These questions are mapped directly to their corresponding study path topics and displayed inside the "Learn" notes view (e.g., *"This question was asked in 2024 for 7 marks"*). This maps study materials directly to real exam questions.

### 17.7 Credit System Architecture
* **Decision:** Use existing **daily action counters for free users**, introduce a **numeric credit pool for Pro users**.
* **Details:** Free users keep the daily counter pattern (`plans_generated: 1/day`, `notes_generated: 3/day`). Pro users get a monthly credit pool allowing burst usage. Requires extending `lib/credits-system.ts` with tier-aware logic.

### 17.8 LLM Provider Strategy
* **Decision:** **Groq primary, OpenAI GPT-4o fallback** for all new LLM calls.
* **Details:** System tries Groq first (fast, cheap). Falls back to OpenAI if all Groq keys are exhausted or rate-limited. Requires a `lib/llm-provider.ts` abstraction layer.

### 17.9 Missed Session Detection
* **Decision:** Use **Vercel Cron** for midnight missed-session checks.
* **Details:** Runs daily at midnight IST (18:30 UTC), queries active plans for pending tasks from yesterday, triggers rescheduling.

### 17.10 Task Locking Granularity
* **Decision:** Locking is at the **topic level only**. All task types within an unlocked topic are available simultaneously.
* **Details:** Students can approach tasks in any order within a topic (quiz first, notes first, etc.). Sequential locking applies only between topics.

### 17.11 Topic Completion Criteria
* **Decision:** A topic is complete when **any 2 of 3 task types** (Learn, Practice, Quiz) are finished.
* **Details:** Flexible completion respects different study styles. Review tasks don't count toward completion (they're SRS-driven and recurring).

### 17.12 Study Plan View Modes
* **Decision:** Implement **all 3 view modes** for v1: Timeline (Gantt), Calendar, and Topic cards.
* **Details:** Full set of views delivers a premium product feel. Gantt chart is the strongest visual differentiator.

### 17.13 Feature Entry Point
* **Decision:** Goal Setup embedded as **onboarding Steps 3-4 with no skip option**. Material upload has a **smart fallback**.
* **Details:** Every new user must set an exam goal. If no materials are uploaded, a lighter plan is generated from subject name + LLM general knowledge. Plan can be "upgraded" later when materials are added.

### 17.14 Plan Upgrade via Topic Diff UI
* **Decision:** When materials are uploaded after a fallback plan exists, show a **topic diff review screen**.
* **Details:** System extracts topics from new materials, fuzzy-matches against existing plan topics, presents additions/modifications/removals. Student selects which changes to apply. Completed topics are never removed.

### 17.15 Silent Rescheduling
* **Decision:** Adaptive rescheduling happens **silently server-side** with no student notification.
* **Details:** Students see the updated plan on next app open. No toasts, banners, or confirmation dialogs. Changes are typically small (1-2 task redistributions).

### 17.16 Quiz-to-SRS Quality Mapping
* **Decision:** Graduated mapping: 0-40% → quality 1, 41-60% → quality 2, 61-75% → quality 3, 76-85% → quality 4, 86-100% → quality 5.
* **Details:** Gives SM-2 nuanced input for more accurate spaced repetition intervals.

### 17.17 MCQ Only for v1
* **Decision:** v1 quizzes are **MCQ only**. Short-answer and exam-style questions deferred to v1.1.
* **Details:** AI grading of free-text is unreliable and expensive. MCQ auto-grading is deterministic and already implemented.

### 17.18 Simple Streak Counter
* **Decision:** **Flame icon + counter**. No rewards, penalties, or freeze tokens. Resets on missed day.
* **Details:** Motivational indicator only. Consecutive days with ≥1 completed task. Breaking a streak has no consequence.

### 17.19 Readiness Score Instead of Predicted Grade
* **Decision:** Display a **"Readiness Score" (0-100%)** instead of a predicted letter grade.
* **Details:** Avoids misleading students with grade promises. Calculated from weighted quiz scores adjusted by completion %. Shows progress trajectory.

### 17.20 Share Card via Vercel OG
* **Decision:** Use **`@vercel/og`** with Edge Runtime for dynamic OG image generation.
* **Details:** JSX template renders to PNG at the edge. Shows exam name, days remaining, topics covered, readiness score. Served via OG meta tags.

### 17.21 Existing User Dashboard CTA
* **Decision:** Show a prominent **"Create Study Plan" CTA card** on the dashboard for users without an active plan.
* **Details:** Non-disruptive card in the widget area. Links to `/study-path/setup`. Disappears once a plan is created.

---

*This document is the single source of truth for the Goal-Based AI Study Path Generator feature. All further discussion, task creation, and implementation decisions should reference and update this spec.*

