# AI Academic Strategist — Global Product Roadmap

> **Goal**: Convert a GTU-specific study tool into a global AI tutor for any university student, anywhere
> **Stack**: Next.js · Supabase · Groq · pgvector
> **Starting Point**: Phase 0 + 2A complete, local-first GTU assumptions throughout

---

## The Core Problem to Solve

Right now the app is GTU-shaped:
- Subject codes like `"GTU-CS-DSA"` are hardcoded
- PYQ data is manually seeded for one university
- No onboarding — app assumes who the student is
- `"temp-dev-user"` for everyone — no real auth
- English-only prompts

To go global, one rule: **the app must work for any student who uploads their own syllabus and past papers**, regardless of university, country, or language.

---

## Phase Overview

| Phase | Name | Goal | Est. Time |
|-------|------|------|-----------|
| G0 | Auth & Identity | Every user gets their own account | 8–10 hrs |
| G1 | Universal Onboarding | App learns who the student is on signup | 6–8 hrs |
| G2 | User-Driven Content | Student uploads their own syllabus + papers | 8–10 hrs |
| G3 | Remove All Hardcoding | App is fully university-agnostic | 4–6 hrs |
| G4 | Multi-Language Support | App works in student's own language | 10–14 hrs |
| G5 | Deploy & Go Live | Public URL, monitoring, error tracking | 6–8 hrs |
| G6 | Grow User Base | Get first 100 real users | Ongoing |
| G7 | Teacher & Institute Layer | B2B — sell to institutions globally | 20–28 hrs |
| G8 | Monetization | Stripe, pricing plans, license management | 10–14 hrs |
| G9 | Scale & Ecosystem | Mobile, API, marketplace | Long-term |

---

## Phase G0 — Auth & Identity (8–10 hours)

> Replace `"temp-dev-user"` with real user accounts. Nothing else works at scale without this.

### G0.1 — Enable Supabase Auth

Update `lib/supabase-client.ts`:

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

### G0.2 — Create Auth Pages

Create these files:
- `app/auth/login/page.tsx` — email + password login
- `app/auth/signup/page.tsx` — signup form
- `app/auth/callback/route.ts` — handles OAuth redirect

Minimal login page:

```typescript
"use client";
import { supabase } from "@/lib/supabase-client";

export default function Login() {
  const handleLogin = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) router.push("/");
  };

  return (
    <form onSubmit={handleLogin}>
      <input type="email" placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Sign In</button>
    </form>
  );
}
```

### G0.3 — Replace All `"temp-dev-user"` Strings

Search codebase:
```bash
grep -r "temp-dev-user" .
```

Replace every occurrence with:
```typescript
const user = await getCurrentUser();
const userId = user?.id;
```

### G0.4 — Protect Routes with Middleware

Create `middleware.ts` at project root:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const { data: { session } } = await supabase.auth.getSession();

  const protectedPaths = ["/dashboard", "/copilot", "/study", "/pyq-analysis"];
  const isProtected = protectedPaths.some(p => request.nextUrl.pathname.startsWith(p));

  if (isProtected && !session) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  return NextResponse.next();
}
```

### G0 Checklist

- [ ] Signup → email confirmation works
- [ ] Login → redirects to home
- [ ] Unauthenticated user → redirected to `/auth/login`
- [ ] All `"temp-dev-user"` strings removed
- [ ] `npx tsc --noEmit` passes
- [ ] Commit: `feat: add Supabase Auth and protected routes`

---

## Phase G1 — Universal Onboarding (6–8 hours)

> The app currently assumes GTU. Onboarding makes the app learn who each student is on first login.

### G1.1 — Create Onboarding Flow

New file: `app/onboarding/page.tsx`

Questions to ask on first login:
1. What's your name?
2. What university/institution are you at?
3. What degree/course? (e.g., B.Tech Computer Engineering)
4. What year/semester?
5. What subjects are you studying this semester? (multi-select or free text)
6. What's your primary language? (for AI responses)

```typescript
export default function Onboarding() {
  const steps = ["name", "university", "course", "semester", "subjects", "language"];
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({});

  const handleComplete = async () => {
    await supabase.from("user_profiles").upsert({
      user_id: user.id,
      ...profile,
      onboarding_complete: true,
    });
    router.push("/");
  };

  return <OnboardingStep step={steps[step]} onNext={(data) => {
    setProfile(prev => ({ ...prev, ...data }));
    step < steps.length - 1 ? setStep(s => s + 1) : handleComplete();
  }} />;
}
```

### G1.2 — Gate App Behind Onboarding

In `middleware.ts`, add a check:

```typescript
// If logged in but onboarding not done → redirect to /onboarding
if (session && !profile?.onboarding_complete && !pathname.startsWith("/onboarding")) {
  return NextResponse.redirect(new URL("/onboarding", request.url));
}
```

### G1.3 — Update Supabase `user_profiles` Schema

Add columns:
```sql
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS university TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS course TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS semester INTEGER;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS subjects TEXT[];
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT FALSE;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS country TEXT;
```

### G1 Checklist

- [ ] New user sees onboarding on first login
- [ ] All fields saved to `user_profiles` in Supabase
- [ ] Returning user skips onboarding
- [ ] Profile data is accessible in chat route
- [ ] Commit: `feat: add universal onboarding flow`

---

## Phase G2 — User-Driven Content (8–10 hours)

> Remove all manually seeded GTU data. Let students bring their own syllabus and past papers. The RAG pipeline already handles this — you just need to surface it properly.

### G2.1 — Add Document Type Tagging

When a student uploads a file, ask what it is:

```typescript
// In your upload component, add a type selector:
<select onChange={(e) => setDocType(e.target.value)}>
  <option value="notes">My Notes</option>
  <option value="syllabus">Syllabus</option>
  <option value="past_paper">Past Exam Paper</option>
  <option value="textbook">Textbook Chapter</option>
</select>
```

Save this tag in `uploaded_documents` table:
```sql
ALTER TABLE uploaded_documents ADD COLUMN IF NOT EXISTS doc_type TEXT DEFAULT 'notes';
ALTER TABLE uploaded_documents ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE uploaded_documents ADD COLUMN IF NOT EXISTS year INTEGER; -- for past papers
```

### G2.2 — Drive PYQ Analysis from Uploaded Papers

Update `lib/pyq-analyzer.ts` to query from user's own uploads instead of hardcoded data:

```typescript
export async function getPYQAnalysis(userId: string, subject: string) {
  // Fetch user's uploaded past papers for this subject
  const { data: papers } = await supabase
    .from("uploaded_documents")
    .select("*")
    .eq("user_id", userId)
    .eq("doc_type", "past_paper")
    .eq("subject", subject);

  if (!papers || papers.length === 0) {
    return { topicFrequency: [], marksPerTopic: {}, message: "Upload past papers to see analysis" };
  }

  // Run existing analysis logic on user's papers
  return analyzePatterns(papers);
}
```

### G2.3 — Drive Syllabus Awareness from Uploaded Syllabus

Update `lib/central-intelligence.ts` to inject syllabus context:

```typescript
// Pull syllabus chunks from RAG for this user
const syllabusChunks = await searchDocuments(userId, "syllabus topics units chapters", {
  doc_type: "syllabus"
});

const systemPrompt = `
  You are an AI tutor for ${profile.name} studying ${profile.course} at ${profile.university}.
  
  Their current syllabus covers:
  ${syllabusChunks.map(c => c.content).join("\n")}
  
  Weak areas: ${profile.weak_areas?.join(", ") || "none identified yet"}
  Strong areas: ${profile.strong_areas?.join(", ") || "none identified yet"}
`;
```

### G2.4 — Add Empty State Prompts

When a student hasn't uploaded anything yet, show clear calls to action:

```typescript
// In PYQ page:
if (papers.length === 0) {
  return (
    <EmptyState
      title="No past papers yet"
      description="Upload your past exam papers and we'll analyze which topics appear most, so you know exactly what to study."
      action={{ label: "Upload Past Papers", href: "/documents?type=past_paper" }}
    />
  );
}
```

### G2 Checklist

- [ ] Upload UI has document type selector (notes / syllabus / past paper / textbook)
- [ ] PYQ analysis runs on user's uploaded papers, not hardcoded data
- [ ] Chat system prompt uses uploaded syllabus context
- [ ] Empty states guide users to upload content
- [ ] Commit: `feat: user-driven syllabus and PYQ content`

---

## Phase G3 — Remove All Hardcoding (4–6 hours)

> Audit every file for GTU-specific strings and replace with dynamic values.

### G3.1 — Find All Hardcoded Values

```bash
# Run these searches in your project root:
grep -r "GTU" . --include="*.ts" --include="*.tsx"
grep -r "gtu" . --include="*.ts" --include="*.tsx"
grep -r "Gujarat" . --include="*.ts" --include="*.tsx"
grep -r "engineering" . --include="*.ts" --include="*.tsx" -i
grep -r "hardcoded\|TODO\|FIXME\|temp-" . --include="*.ts" --include="*.tsx"
```

### G3.2 — Replace with Dynamic Profile Values

For every hardcoded string found, replace with user profile data:

| Hardcoded | Replace with |
|-----------|-------------|
| `"GTU-CS-DSA"` | `profile.subjects[0]` or selected subject |
| `"GTU engineering student"` | `${profile.course} student at ${profile.university}` |
| `"semester 6"` | `semester ${profile.semester}` |
| `"temp-dev-user"` | `user.id` (should be done in G0) |
| `"en"` (language) | `profile.preferred_language` |

### G3.3 — Make AI Prompts Dynamic

In `lib/central-intelligence.ts`, update the base system prompt:

```typescript
function buildSystemPrompt(profile: UserProfile): string {
  return `
You are an intelligent academic tutor helping ${profile.name || "a student"}.

Student Context:
- University: ${profile.university || "not specified"}
- Course: ${profile.course || "not specified"}
- Semester: ${profile.semester ? `Semester ${profile.semester}` : "not specified"}
- Subjects this semester: ${profile.subjects?.join(", ") || "not specified"}
- Country: ${profile.country || "not specified"}

Learning Context:
- Weak areas: ${profile.weak_areas?.join(", ") || "none identified yet"}
- Strong areas: ${profile.strong_areas?.join(", ") || "none identified yet"}
- Recent topics: ${profile.recent_topics?.slice(0, 5).join(", ") || "just getting started"}

Instructions:
- Respond in ${profile.preferred_language === "en" ? "English" : profile.preferred_language}
- Focus on the student's weak areas
- Reference their specific course and university context when relevant
- Use examples appropriate for their level and field
  `.trim();
}
```

### G3 Checklist

- [ ] Zero GTU-specific strings remaining in codebase
- [ ] All prompts use dynamic profile values
- [ ] App tested with a fake non-GTU profile (e.g., MIT Computer Science, Semester 3)
- [ ] Commit: `refactor: remove all university-specific hardcoding`

---

## Phase G4 — Multi-Language Support (10–14 hours)

> Students in Europe, Southeast Asia, and Latin America study in their own languages. Support them.

### G4.1 — Language Detection & Storage

Already captured in onboarding (Phase G1). The `preferred_language` column stores the user's choice.

Priority languages to support first (by student population):
1. English (default)
2. Hindi
3. Spanish
4. Portuguese (Brazil)
5. French
6. Arabic
7. Mandarin Chinese

### G4.2 — Dynamic AI Response Language

Update every system prompt to include:

```typescript
const languageInstruction = profile.preferred_language !== "en"
  ? `IMPORTANT: Respond entirely in ${getLanguageName(profile.preferred_language)}. Do not switch to English.`
  : "";
```

Add to base system prompt:
```typescript
`${languageInstruction}

You are an AI tutor for ${profile.name}...`
```

### G4.3 — Translate UI Strings

Use `next-intl` for UI translation:

```bash
npm install next-intl
```

Create translation files:
```
messages/
  en.json
  hi.json
  es.json
  pt.json
  fr.json
  ar.json
  zh.json
```

Example `messages/hi.json`:
```json
{
  "dashboard": {
    "title": "डैशबोर्ड",
    "cardsdue": "{count} कार्ड आज समीक्षा के लिए तैयार हैं",
    "weakareas": "कमज़ोर विषय",
    "strongareas": "मजबूत विषय"
  },
  "onboarding": {
    "welcome": "स्वागत है!",
    "university": "आप किस विश्वविद्यालय में पढ़ते हैं?"
  }
}
```

### G4.4 — RTL Support for Arabic

In `app/layout.tsx`:
```typescript
const isRTL = profile?.preferred_language === "ar";

<html lang={profile?.preferred_language || "en"} dir={isRTL ? "rtl" : "ltr"}>
```

Add RTL-aware Tailwind classes where needed:
```typescript
// Instead of: ml-4
// Use: ms-4 (margin-start, RTL-aware)
```

### G4 Checklist

- [ ] AI responds in user's chosen language
- [ ] UI text is translated for top 3 languages (en, hi, es)
- [ ] Language can be changed in profile settings
- [ ] Arabic UI renders correctly RTL
- [ ] Commit: `feat: multi-language support for AI responses and UI`

---

## Phase G5 — Deploy & Go Live (6–8 hours)

> Get a public URL. No users can use it on localhost.

### G5.1 — Deploy to Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

### G5.2 — Set Environment Variables on Vercel

In the Vercel dashboard → Project Settings → Environment Variables, add:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GROQ_API_KEY=your_groq_key
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

### G5.3 — Add Error Tracking (Sentry)

```bash
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

This catches crashes in production before users report them.

### G5.4 — Add Usage Analytics (PostHog)

```bash
npm install posthog-js
```

Track key events:
```typescript
posthog.capture("chat_message_sent", { subject: profile.subjects[0] });
posthog.capture("document_uploaded", { doc_type: docType });
posthog.capture("pyq_analysis_viewed", { university: profile.university });
posthog.capture("onboarding_completed", { country: profile.country });
```

This tells you what real users are actually doing.

### G5.5 — Add Rate Limiting on `/api/chat`

```bash
npm install @upstash/ratelimit @upstash/redis
```

```typescript
// In app/api/chat/route.ts
import { Ratelimit } from "@upstash/ratelimit";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(20, "1 m"), // 20 requests per minute
});

const { success } = await ratelimit.limit(userId);
if (!success) return Response.json({ error: "Too many requests" }, { status: 429 });
```

### G5 Checklist

- [ ] App live at a public URL (Vercel)
- [ ] All env vars set on Vercel
- [ ] Sentry set up — first error alert arrives
- [ ] PostHog set up — first event tracked
- [ ] Rate limiting active on `/api/chat`
- [ ] Test full flow on live URL (signup → onboarding → upload → chat)
- [ ] Commit: `feat: production deployment with monitoring`

---

## Phase G6 — Get First 100 Users (Ongoing)

> Nothing matters until real people use it. Distribution is a feature.

### Week 1 — Friends & Classmates (0 → 10 users)

- Share the URL with 10 people at your college personally
- Sit with them while they use it — watch where they get confused
- Fix the top 3 friction points immediately

### Week 2 — Communities (10 → 50 users)

Post in these places:

**Reddit**:
- r/learnprogramming — *"Built an AI tutor that remembers your weak areas and analyzes past papers"*
- r/GetStudying — *"AI study tool that works for any university"*
- r/cscareerquestions
- r/EngineeringStudents

**Discord**:
- CS student servers
- Study-with-me servers
- University-specific Discord servers

**LinkedIn**:
- Post your build story — what you built, why, what you learned

### Week 3-4 — Product Hunt & Feedback Loop (50 → 100 users)

- Launch on Product Hunt (prepare assets: description, screenshots, demo GIF)
- Add a feedback button inside the app → Google Form or Typeform
- Read every piece of feedback. Reply personally.

### What to Track

- **DAU** (Daily Active Users) — are people coming back?
- **Documents uploaded per user** — are they actually using the core feature?
- **Messages sent per session** — is the chat valuable?
- **Onboarding completion rate** — are people dropping off mid-onboarding?

---

## Phase G7 — Teacher & Institute Layer (20–28 hours)

> Once you have students, teachers will want access. This is how you grow fast — one teacher brings 60 students.

### G7.1 — Teacher Account Type

Add a `role` column to `user_profiles`:
```sql
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'student';
-- Values: 'student', 'teacher', 'admin'
```

Add a "Sign up as Teacher" option on the signup page.

### G7.2 — Teacher Can Create Batches

New table:
```sql
CREATE TABLE batches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  subject TEXT,
  university TEXT,
  invite_code TEXT UNIQUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE batch_members (
  batch_id UUID REFERENCES batches(id),
  student_id UUID REFERENCES auth.users(id),
  joined_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (batch_id, student_id)
);
```

### G7.3 — Teacher Uploads Syllabus for the Batch

Teacher uploads syllabus + past papers → all students in the batch get access automatically.

```typescript
// When teacher uploads a doc with batch_id:
await supabase.from("uploaded_documents").insert({
  user_id: teacher.id,
  batch_id: batchId,        // NEW: shared with batch
  doc_type: "syllabus",
  is_shared: true,
});

// In RAG search: include batch docs in addition to personal docs
const chunks = await searchDocuments(userId, query, { batchId: student.batch_id });
```

### G7.4 — Teacher Analytics Dashboard

New page: `app/teacher/dashboard/page.tsx`

```typescript
// Show class-wide patterns
const classData = await supabase
  .from("user_profiles")
  .select("weak_areas, strong_areas, recent_topics")
  .in("user_id", batchStudentIds);

// Aggregate: what topics is the whole class struggling with?
const aggregatedWeaknesses = aggregateWeakAreas(classData);
```

Display:
- Topics where 50%+ of students are struggling
- Average engagement per student
- Who hasn't logged in this week
- Which students need urgent attention

### G7 Checklist

- [ ] Teacher role exists and is gated separately from student view
- [ ] Teacher can create a batch with an invite code
- [ ] Students can join batch via invite code
- [ ] Teacher-uploaded syllabus is accessible to all batch students
- [ ] Teacher analytics dashboard shows class-wide weak areas
- [ ] Commit: `feat: teacher dashboard and batch management`

---

## Phase G8 — Monetization (10–14 hours)

> Only add payments after you have users who want to pay. Don't build this before G6.

### Pricing Model

| Plan | Who | Price | Features |
|------|-----|-------|----------|
| **Free** | Individual students | $0 | 5 doc uploads, 50 messages/day |
| **Student Pro** | Individual students | $7/month | Unlimited uploads + messages, PYQ analysis, SRS |
| **Batch** | Teachers (up to 60 students) | $49/month | Everything + teacher dashboard + class analytics |
| **Institute** | College/coaching center | $299/month | Unlimited batches + admin panel + priority support |

### G8.1 — Set Up Stripe

```bash
npm install stripe @stripe/stripe-js
```

```typescript
// app/api/checkout/route.ts
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const { plan, userId } = await req.json();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: STRIPE_PRICE_IDS[plan], quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing/success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
    client_reference_id: userId,
  });

  return Response.json({ url: session.url });
}
```

### G8.2 — Enforce Plan Limits

```typescript
// lib/plan-limits.ts
export const PLAN_LIMITS = {
  free: { uploads: 5, messagesPerDay: 50 },
  student_pro: { uploads: Infinity, messagesPerDay: Infinity },
  batch: { uploads: Infinity, messagesPerDay: Infinity },
};

export async function checkPlanLimit(userId: string, action: "upload" | "message") {
  const plan = await getUserPlan(userId);
  const limits = PLAN_LIMITS[plan];
  const usage = await getUserUsageToday(userId);

  if (action === "upload" && usage.uploads >= limits.uploads) {
    return { allowed: false, reason: "Upload limit reached. Upgrade to Pro." };
  }
  if (action === "message" && usage.messages >= limits.messagesPerDay) {
    return { allowed: false, reason: "Daily message limit reached. Upgrade to Pro." };
  }

  return { allowed: true };
}
```

### G8 Checklist

- [ ] Stripe account set up, test keys in `.env.local`
- [ ] Checkout page works in test mode
- [ ] Free plan limits enforced (upload cap, message cap)
- [ ] Upgrade prompt shows when limit is hit
- [ ] Webhook: subscription cancelled → plan downgraded
- [ ] Commit: `feat: Stripe payments and plan limits`

---

## Phase G9 — Scale & Ecosystem (Long-term)

> After you have paying users. Not before.

### Mobile App
- Use React Native + Expo with the same Supabase backend
- Priority features for mobile: daily SRS flashcard review, quick chat, notifications ("3 cards due today")

### Public API
- Let other developers build on top of your PYQ analysis engine
- Charge per API call
- Opens a developer ecosystem around your data

### Content Marketplace
- Let teachers publish their syllabus + PYQ packs for specific universities
- Other students buy the pack ($2–5)
- You take 30% platform cut
- Incentivizes content creation, solves the cold-start problem for new universities

### LMS Integrations
- Moodle, Google Classroom, Canvas integrations
- Lets schools plug your AI tutor directly into their existing system
- Enterprise sales motion

---

## Global Expansion Priority (by student population)

| Region | Target Universities | Language | Notes |
|--------|-------------------|----------|-------|
| India | IITs, NITs, State universities | Hindi + English | Largest addressable market |
| Southeast Asia | Indonesia, Philippines, Vietnam | Bahasa, Filipino, Vietnamese | High mobile usage |
| Latin America | Brazil, Mexico, Colombia | Portuguese, Spanish | Large unserved market |
| Middle East | Egypt, Saudi, UAE | Arabic | RTL support needed (G4) |
| Europe | Germany, France, Spain | German, French, Spanish | Competitive, but high LTV |
| Africa | Nigeria, Kenya, South Africa | English, Swahili | High growth, mobile-first |

---

## Summary — What to Build in Order

```
G0 → Auth (real user accounts)
G1 → Onboarding (learn who the student is)
G2 → User uploads (student brings their own content)
G3 → Remove hardcoding (app works for any university)
G4 → Multi-language (app works in any language)
G5 → Deploy (get a public URL)
G6 → Get users (distribution)
G7 → Teachers (institutional growth)
G8 → Payments (revenue)
G9 → Scale (ecosystem, mobile, API)
```

**The rule**: Don't start the next phase until the current one is verified and committed.

---

## Files to Create / Modify (Full List)

### New Files
- `app/auth/login/page.tsx`
- `app/auth/signup/page.tsx`
- `app/auth/callback/route.ts`
- `app/onboarding/page.tsx`
- `app/teacher/dashboard/page.tsx`
- `app/teacher/batches/page.tsx`
- `app/billing/page.tsx`
- `app/api/checkout/route.ts`
- `lib/plan-limits.ts`
- `lib/license-manager.ts`
- `lib/teacher-analytics.ts`
- `middleware.ts`
- `messages/en.json`
- `messages/hi.json`
- `messages/es.json`

### Modified Files
- `lib/supabase-client.ts` — add auth helpers
- `lib/central-intelligence.ts` — dynamic system prompts, language support
- `lib/pyq-analyzer.ts` — user-driven content instead of hardcoded data
- `app/api/chat/route.ts` — rate limiting, language, dynamic prompts
- `app/layout.tsx` — RTL support, language direction
- `app/dashboard/page.tsx` — real user data

### Database Changes (Supabase SQL Editor)
- Add `university`, `course`, `semester`, `subjects`, `preferred_language`, `onboarding_complete`, `country`, `role` to `user_profiles`
- Add `doc_type`, `subject`, `year`, `batch_id`, `is_shared` to `uploaded_documents`
- Create `batches` table
- Create `batch_members` table
- Create `teacher_licenses` table
