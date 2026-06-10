# AI Academic Strategist — Master Action Plan

> **Stack:** Next.js 16 · React 19 · TypeScript · Supabase · Groq · pgvector · Tailwind v4  
> **Current State:** Phase 2B + 2C complete on `blackboxai/enhancement-suggestions` branch  
> **This doc replaces:** ROADMAP.md, GLOBAL-PRODUCT-ROADMAP.md, README-ROADMAP.md, IMPLEMENTATION_ROADMAP.md, PHASE-2-ROADMAP.md, TODAY-ACTION.md, TODAYS-WORK.md, and all duplicates

---

## Current Status Snapshot

| Area | Status | Notes |
|------|--------|-------|
| Multi-agent router | ✅ Done | `lib/agent-router.ts` — 5 agents wired |
| RAG pipeline | ✅ Done | `lib/rag.ts` + `lib/embeddings.ts` |
| SRS engine | ✅ Done | `lib/srs-engine.ts` — scheduling logic complete |
| PYQ visualization | ✅ Done | `lib/pyq-visualization.ts` + `PYQInsights.tsx` |
| Dashboard real data | ✅ Done | SRS widgets hooked up |
| Central intelligence | ✅ Done | `lib/central-intelligence.ts` assembles context |
| Profile updater v2 | ✅ Done | Confidence scoring, noise filtering |
| Credits system | ✅ Done | Daily limits per action type |
| Razorpay integration | ✅ File exists | Not wired to UI |
| Auth | ❌ Missing | Still `temp-dev-user` hardcoded everywhere |
| Memory injection | ❌ Not wired | `profile-updater-v2.ts` exists, not called in chat route |
| Onboarding | ❌ Missing | Route exists, no real flow |
| Intelligence cache | ⚠️ Partial | `intelligence-cache.ts` exists, not consistently used |
| Tests | ❌ Zero | `vitest` configured, no test files |
| Deployment | ❌ Missing | No Vercel/Railway config |

---

## Priority Order

```
P0 → Auth (blocks everything)
P1 → Memory injection (highest user value)
P2 → Performance (7 DB calls/message is a UX killer)
P3 → Onboarding (required for any real users)
P4 → Cleanup (delete doc noise, fix TypeScript)
P5 → Polish (UI, error states, mobile)
P6 → Monetization (only after real users exist)
P7 → Scale (globalization, B2B)
```

---

## P0 — Auth (Kill `temp-dev-user`) — ~3 hours

**Why first:** Every other feature is single-tenant without this. Razorpay, credits, memory — all fake until users are real.

### Tasks

**P0.1 — Update `lib/supabase.ts`**
```typescript
import { createBrowserClient } from "@supabase/ssr";

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function getCurrentUser() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user ?? null;
}
```

**P0.2 — Create auth pages**
- `app/auth/login/page.tsx` — email + password
- `app/auth/signup/page.tsx` — signup form
- `app/auth/callback/route.ts` — OAuth redirect handler

**P0.3 — Replace all `temp-dev-user` strings**
```bash
grep -rn "temp-dev-user\|DEFAULT_USER_ID" . --include="*.ts" --include="*.tsx"
```
Replace every hit with:
```typescript
const user = await getCurrentUser();
if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
const userId = user.id;
```

**P0.4 — Add middleware for route protection**

Create `middleware.ts` at project root:
```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  // Protected paths
  const protectedPaths = ["/dashboard", "/copilot", "/study", "/pyq-analysis", "/career"];
  const isProtected = protectedPaths.some(p => request.nextUrl.pathname.startsWith(p));
  if (isProtected) {
    // Check session and redirect to /auth/login if absent
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth).*)"],
};
```

**P0 Checklist**
- [ ] Signup with email confirmation works
- [ ] Login redirects to `/dashboard`
- [ ] Unauth user hitting `/dashboard` → redirected to `/auth/login`
- [ ] Zero occurrences of `temp-dev-user` remain (`grep` confirms)
- [ ] `npm run build` passes with no TypeScript errors

---

## P1 — Wire Memory Injection into Chat Route — ~2 hours

**Why:** `profile-updater-v2.ts` already has confidence-scored weakness detection. `central-intelligence.ts` already assembles context. The chat route just isn't calling them.

### Tasks

**P1.1 — Update `app/api/chat/route.ts`**

Find the POST handler and add before the LLM call:
```typescript
import { assembleIntelligence } from "@/lib/central-intelligence";
import { extractAndUpdateProfile } from "@/lib/profile-updater-v2";

// Inside POST handler:
const intelligencePackage = await assembleIntelligence(
  lastUserMessage,
  userId,
  sessionId,
  { model: "text-embedding-3-small", threshold: 0.7, topK: 5 }
);

// Build system prompt using intelligencePackage
// ...after LLM response:
await extractAndUpdateProfile(userId, messages, aiResponseText);
```

**P1.2 — Verify profile updates persist**
```sql
-- In Supabase SQL editor after a test chat:
SELECT weak_areas, strong_areas, recent_topics
FROM user_profiles
WHERE user_id = '<your-test-user-id>';
```

**P1.3 — Test the memory loop**
1. Chat: "I'm struggling with binary trees"
2. Chat: "Explain sorting algorithms"
3. Chat: "What should I focus on?"
4. Expected: AI references trees + sorting from memory

**P1 Checklist**
- [ ] `assembleIntelligence` called in chat route
- [ ] `extractAndUpdateProfile` called after every LLM response
- [ ] Profile table updates after conversations
- [ ] AI mentions previously discussed weak areas naturally
- [ ] No regression on response latency > 200ms extra

---

## P2 — Fix the 7 DB Calls Per Message — ~2 hours

**Why:** `central-intelligence.ts` currently makes 7+ Supabase round-trips on every single message. At 100ms each, that's 700ms of pure waiting before the LLM even starts.

The `intelligence-cache.ts` file already exists but is only partially used.

### Caching Strategy

| Data | TTL | Reason |
|------|-----|--------|
| `studentProfile` | 5 min | Changes rarely |
| `weakAreas` | 5 min | Same |
| `strongAreas` | 5 min | Same |
| `learningStats` | 5 min | Same |
| `jsonProfile` | 10 min | File-based, very stable |
| `activeRoadmap` | 10 min | Set and forget |
| `careerProfile` | 10 min | Set and forget |
| `dashboardInsights` | 5 min | Batch computed |
| `dueReviews` | 1 min | Can change if user completes review |
| RAG context | **Never cache** | Query-specific |
| PYQ data | **Never cache** | Only runs on exam queries |

### Tasks

**P2.1 — Wrap all slow fetches in `central-intelligence.ts`**
```typescript
// Pattern to apply for each fetch:
const weakAreas = getCached<string[]>(userId, "weakAreas")
  ?? await getWeakAreas(userId).then(data => {
    setCached(userId, "weakAreas", data, 5 * 60 * 1000);
    return data;
  });
```

**P2.2 — Fetch SRS reviews once per session**

In `app/api/chat/route.ts`, when a new session starts, fetch `dueReviews` and attach to session metadata. Subsequent messages in the same session pull from session cache, not DB.

**P2.3 — Measure before and after**
```typescript
// Add to chat route temporarily:
const start = Date.now();
const pkg = await assembleIntelligence(...);
console.log(`Intelligence assembly: ${Date.now() - start}ms`);
```

Target: under 150ms for cached users, under 400ms for cold start.

**P2 Checklist**
- [ ] All 7 fetches wrapped with `getCached` / `setCached`
- [ ] SRS reviews fetched once per session
- [ ] Measured: cached response assembly < 150ms
- [ ] No stale data bugs (cache invalidation on profile update)

---

## P3 — Onboarding Flow — ~3 hours

**Why:** Right now the app assumes GTU. Any new user lands on a blank dashboard with no context. Onboarding is the first impression.

### Tasks

**P3.1 — Create `app/onboarding/page.tsx`**

Multi-step form (no page reloads, client-side state):
1. **Step 1:** Name + University + Degree + Year/Semester
2. **Step 2:** Subjects this semester (multi-select or free text)
3. **Step 3:** Upload optional: syllabus PDF or past papers
4. **Step 4:** "Your dashboard is ready" → redirect to `/dashboard`

**P3.2 — Save onboarding data to `user_profiles`**
```typescript
const { error } = await supabase
  .from("user_profiles")
  .upsert({
    user_id: userId,
    name: formData.name,
    university: formData.university,
    degree: formData.degree,
    semester: formData.semester,
    subjects: formData.subjects,
    onboarding_complete: true,
  });
```

**P3.3 — Gate app behind onboarding**

In `middleware.ts`: if user is authenticated but `onboarding_complete` is false, redirect to `/onboarding`.

**P3.4 — Remove GTU hardcoding**
```bash
grep -rn "GTU\|\"GTU-CS-\|gtu" . --include="*.ts" --include="*.tsx"
```
Replace hardcoded subject codes with `user.university + "-" + user.subjectCode` pattern pulled from profile.

**P3 Checklist**
- [ ] New user → lands on `/onboarding` after signup
- [ ] Onboarding data saved to `user_profiles`
- [ ] GTU strings gone from codebase
- [ ] Returning user skips onboarding

---

## P4 — Codebase Cleanup — ~2 hours

**Why:** 20+ markdown docs in root, duplicate files, and dead code are creating confusion and bloat.

### Tasks

**P4.1 — Delete redundant docs from root**

Keep only:
- `README.md` (update it)
- This file (rename to `PLAN.md`)
- `ARCHITECTURE-ANALYSIS.md` (genuinely useful)
- `supabase-schema.sql`
- `.env.example`

Delete everything else: `ROADMAP.md`, `GLOBAL-PRODUCT-ROADMAP.md`, `README-ROADMAP.md`, `IMPLEMENTATION_ROADMAP.md`, `PHASE-2-ROADMAP.md`, `TODAY-ACTION.md`, `TODAYS-WORK.md`, all `PHASE-*.md` files, etc.

**P4.2 — Fix TypeScript errors**
```bash
npx tsc --noEmit 2>&1 | head -50
```
Fix all errors. Do not use `any` as a band-aid.

**P4.3 — Remove dead API routes**

Check these routes — if they have no frontend callers, delete them:
- `app/api/debug/pipeline/route.ts`
- `app/api/debug/documents/route.ts`  
- `app/api/debug/vector-store/route.ts`
- `app/api/mini-gpt/` and `app/api/mini-gpt-karpathy/`

**P4.4 — Remove the corrupted file**

There's a file `app/api/chat/route.ts^J</path` (literal `^J` newline artifact). Delete it:
```bash
find . -name "*^J*" -delete
```

**P4.5 — Remove `github.copilot-chat-0.38.0.vsix` from repo**

A `.vsix` binary in a JS repo is 100% a mistake. Remove it and add to `.gitignore`:
```bash
git rm github.copilot-chat-0.38.0.vsix
echo "*.vsix" >> .gitignore
```

**P4 Checklist**
- [ ] Root directory has ≤ 6 markdown files
- [ ] `npx tsc --noEmit` passes clean
- [ ] No `^J` artifact files remain
- [ ] `.vsix` removed from repo
- [ ] Dead debug routes deleted or clearly marked internal

---

## P5 — UI Polish & Error States — ~4 hours

**Why:** The backend is solid. The user-facing layer has loading spinners missing, error states absent, and mobile layout untested.

### Tasks

**P5.1 — Add loading states to all async components**

Every component that fetches data needs:
```typescript
if (loading) return <Skeleton className="h-32 w-full" />;
if (error) return <ErrorCard message={error.message} onRetry={refetch} />;
```

**P5.2 — Create a reusable `ErrorCard` component**
```
components/ui/ErrorCard.tsx
components/ui/Skeleton.tsx  (if not already in shadcn)
components/ui/EmptyState.tsx
```

**P5.3 — Fix mobile layout**
- Chat panel: test on 375px viewport
- Dashboard: cards should stack vertically on mobile
- Onboarding form: full-width inputs on mobile

**P5.4 — Add toast notifications**
Install and configure `sonner` or use an existing toast library:
- On successful document upload
- On credit limit hit
- On profile save
- On error states

**P5.5 — Stream the chat response**

Currently the chat waits for the full LLM response before showing anything. Switch to streaming:
```typescript
// In app/api/chat/route.ts:
return new Response(
  groq.chat.completions.stream({ ... }),
  { headers: { "Content-Type": "text/event-stream" } }
);
```

**P5 Checklist**
- [ ] No bare spinner-less loading states
- [ ] All API errors surface to user (not just console)
- [ ] Mobile layout tested at 375px
- [ ] Chat response streams token by token

---

## P6 — Tests — ~3 hours

**Why:** `vitest` is already configured. Zero test files exist. A few critical tests prevent regressions when wiring everything together.

### What to Test

**Unit tests (fast, no DB needed):**

| File | What to test |
|------|-------------|
| `lib/profile-updater-v2.ts` | Weakness extraction from sample messages |
| `lib/srs-engine.ts` | Next review scheduling math |
| `lib/pyq-visualization.ts` | `aggregateByUnit()` with mock data |
| `lib/text-chunker.ts` | Chunk sizes within limits |
| `lib/credits-system.ts` | Limit logic, reset at midnight |

**Integration tests (with Supabase test env):**
- Auth flow: signup → session → protected route access
- Chat route: sends message, profile updates, returns response
- Credit gate: 6th message on free tier returns 429

**P6 Checklist**
- [ ] At least 10 unit tests passing
- [ ] `npm test` runs clean in CI
- [ ] Critical paths (auth, chat, credits) have integration tests

---

## P7 — Deployment — ~2 hours

**Why:** Can't get real users without a real URL.

### Tasks

**P7.1 — Deploy to Vercel**
```bash
npm i -g vercel
vercel --prod
```

Set env vars in Vercel dashboard:
- `GROQ_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENROUTER_API_KEY`

**P7.2 — Set up Supabase production project**
- Enable Row Level Security on all tables
- Enable email auth in Supabase Auth settings
- Run `supabase-schema.sql` on production DB
- Enable `pgvector` extension

**P7.3 — Add error monitoring**

Add Sentry (free tier):
```bash
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

**P7.4 — Add a simple analytics ping**

Minimal: log `user_id + event_type + timestamp` to a Supabase `events` table. No third-party needed.

**P7 Checklist**
- [ ] Live URL accessible
- [ ] Signup → onboarding → chat works on production
- [ ] Sentry capturing errors
- [ ] Supabase RLS verified on all tables

---

## P8 — Monetization (After Real Users) — ~1 week

> **Do not start this until you have at least 20 real users using the app weekly.**

### Plan

**Tier 1 — Free**
- 5 chat messages/day
- 2 document uploads/day
- 1 roadmap generation/day
- (already implemented in `credits-system.ts`)

**Tier 2 — Student Pro (₹99/month)**
- Unlimited chat
- 10 document uploads/day
- 5 roadmap generations/day
- SRS daily reminders (push notifications)
- PYQ analysis for all subjects

**Tier 3 — Institute License (₹999/month per batch)**
- Professor dashboard
- Batch upload: syllabus + past papers for all students
- Aggregate class analytics (which topics the batch struggles with)
- Student access management by batch

### Implementation

**P8.1 — Wire Razorpay to subscription plans**

`lib/razorpay.ts` exists. Connect it to a `/pricing` page with plan selection.

**P8.2 — Upgrade `credits-system.ts`**

Currently hardcoded limits. Make limits dynamic based on `user_subscriptions` table:
```sql
CREATE TABLE user_subscriptions (
  user_id UUID REFERENCES auth.users,
  plan TEXT DEFAULT 'free',  -- 'free' | 'pro' | 'institute'
  expires_at TIMESTAMPTZ,
  razorpay_subscription_id TEXT
);
```

**P8.3 — Build the Institute dashboard**

New routes:
- `app/teacher/` — Professor dashboard
- `app/api/teacher/analytics/` — Batch aggregate analytics
- `app/api/teacher/upload/` — Bulk syllabus + PYQ upload

**P8 Checklist**
- [ ] `/pricing` page live with Razorpay checkout
- [ ] Subscription status controls credit limits
- [ ] Institute dashboard shows batch analytics
- [ ] Webhook handles Razorpay payment confirmation

---

## P9 — Globalization (Future)

When GTU users are happy and the product is stable:

- Replace all `"GTU-CS-*"` subject code generation with user-defined codes from onboarding
- Add multi-language support via `next-intl` (start with Hindi + Gujarati)
- Let any student upload their own university syllabus PDF
- Build PYQ pattern analysis that works on any university's past papers, not just pre-seeded GTU data

---

## Things That Are Already Done (Don't Rebuild)

- `lib/agent-router.ts` — Working multi-agent routing
- `lib/rag.ts` + `lib/embeddings.ts` — RAG pipeline
- `lib/srs-engine.ts` — Spaced repetition scheduling
- `lib/pyq-visualization.ts` — PYQ pattern aggregation
- `lib/central-intelligence.ts` — Context assembly (just needs caching)
- `lib/profile-updater-v2.ts` — Weakness extraction with confidence scores
- `lib/credits-system.ts` — Daily credit limits
- `lib/intelligence-cache.ts` — Cache layer (just needs consistent use)
- Dashboard SRS widgets
- Dashboard PYQ insights

---

## What NOT to Do Right Now

- Do not add more AI features before Auth is done
- Do not build the Institute dashboard before you have individual users
- Do not add more markdown planning docs — edit this one
- Do not touch `lib/razorpay.ts` until after deployment with real users
- Do not migrate to a different LLM provider — Groq is fast and free enough
- Do not rewrite the RAG pipeline — it works

---

## Estimated Total Time

| Phase | Hours | Status |
|-------|-------|--------|
| P0 — Auth | 3h | ❌ Todo |
| P1 — Memory injection | 2h | ❌ Todo |
| P2 — Performance | 2h | ❌ Todo |
| P3 — Onboarding | 3h | ❌ Todo |
| P4 — Cleanup | 2h | ❌ Todo |
| P5 — UI Polish | 4h | ❌ Todo |
| P6 — Tests | 3h | ❌ Todo |
| P7 — Deployment | 2h | ❌ Todo |
| P8 — Monetization | ~40h | 🔒 After users |
| P9 — Globalization | ~30h | 🔒 Future |
| **MVP (P0–P7)** | **~21h** | |

---

*Last updated: June 2026*