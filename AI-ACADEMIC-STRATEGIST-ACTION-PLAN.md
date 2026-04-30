# AI Academic Strategist — Step-by-Step Action Plan

> **Project**: AI Academic Strategist (Next.js · Groq · Supabase)
> **Branch**: `blackboxai/enhancement-suggestions`
> **Last Updated**: 2026-04-30

---

## Current Status Snapshot

| Phase | Status | Notes |
|-------|--------|-------|
| Phase 0 — Security & Cleanup | ✅ COMPLETE | Credentials removed, TypeScript clean |
| Phase 2A — Memory Injection | ✅ COMPLETE | Code already built, needs local testing |
| Phase 2B — Dashboard + SRS | ⏳ NEXT | Blocked until 2A is verified |
| Phase 2C — PYQ Visualization | ⏳ BLOCKED | Blocked until 2B is done |
| Phase 3 — Teacher Dashboard | ⏳ BLOCKED | Blocked until 2C is done |

---

## STEP 1 — Verify Phase 2A Locally (1 hour)

> The memory code is written. You just need to confirm it works.

### 1.1 Start the dev server

```bash
cd your-project-folder
npm run dev
```

### 1.2 Run the 3-message test in the browser

Go to `http://localhost:3000` and send these messages in order:

```
Message 1: "Hi, I'm Sam"
Message 2: "Binary trees confuse me"
Message 3: "What am I struggling with?"
```

**Expected**: AI should respond mentioning "trees" and call you "Sam" naturally.

### 1.3 Verify the profile was saved to disk

```bash
cat data/user_profile.json | jq '.["temp-dev-user"]'
```

**Expected output**:
```json
{
  "name": "Sam",
  "weakAreas": ["binary trees"],
  "recentTopics": ["binary trees"],
  "strongAreas": []
}
```

### 1.4 Run TypeScript check

```bash
npx tsc --noEmit
```

**Expected**: Zero errors.

### 1.5 Update PROGRESS.md

Change Phase 2A statuses from `⏳ BLOCKED` → `✅ COMPLETE` and add your commit SHA.

### 1.6 Commit

```bash
git add -A
git commit -m "test: verify Phase 2A memory injection works end-to-end"
git push origin blackboxai/enhancement-suggestions
```

---

## STEP 2 — Phase 2B: Wire Dashboard to Real Data (8–10 hours)

> Replace all mock/hardcoded data in the dashboard with live data from your analytics engines.

### 2.1 Update `app/dashboard/page.tsx`

Import the real data sources:

```typescript
import { getWeaknessAnalysis } from "@/lib/weakness-analyzer";
import { calculateStudentMetrics } from "@/lib/analytics-engine";
import { getSRSCardsDue } from "@/lib/srs-engine";

export default async function Dashboard() {
  const userId = "temp-dev-user"; // Replace with auth later

  const weaknesses = await getWeaknessAnalysis(userId);
  const metrics = await calculateStudentMetrics(userId);
  const srsReview = await getSRSCardsDue(userId);

  return (
    <DashboardCharts
      weakAreas={weaknesses}
      metrics={metrics}
      cardsDueToday={srsReview.count}
    />
  );
}
```

### 2.2 Remove all mock data from `components/DashboardCharts.tsx`

Search for hardcoded arrays like:
```typescript
data: [
  { name: "Week 1", retention: 65 },
  { name: "Week 2", retention: 72 },
  ...
]
```

Replace every one with the real props passed from `page.tsx`.

### 2.3 Create `components/SRSWidgets.tsx`

```typescript
export function SRSDueCard({ cardsDue, nextReview, onStartReview }) {
  return (
    <div className="srs-card">
      <div>🔄</div>
      <h3>{cardsDue} Cards Ready to Review</h3>
      <p>Next: {new Date(nextReview).toLocaleTimeString()}</p>
      <button onClick={onStartReview}>Start Review</button>
    </div>
  );
}
```

### 2.4 Add `SRSDueCard` to the dashboard layout

In `app/dashboard/page.tsx`, add:

```typescript
import { SRSDueCard } from "@/components/SRSWidgets";

// Inside JSX:
<SRSDueCard
  cardsDue={srsReview.count}
  nextReview={srsReview.nextCardAt}
  onStartReview={() => router.push('/study/flashcards')}
/>
```

### 2.5 Verify Phase 2B

- [ ] Dashboard loads without errors
- [ ] Retention graph shows real data (not the hardcoded weeks)
- [ ] SRS widget shows correct count of cards due
- [ ] Clicking "Start Review" navigates to the flashcard page
- [ ] `npm run build` passes with zero errors

### 2.6 Commit

```bash
git add -A
git commit -m "feat: wire dashboard to real analytics data + add SRS widget"
git push origin blackboxai/enhancement-suggestions
```

---

## STEP 3 — Phase 2C: PYQ Pattern Visualization (6–8 hours)

> Surface the exam-critical topic analysis to students as a visual page.

### 3.1 Create `components/PYQWidgets.tsx`

```typescript
import { BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

export function PYQPatternViz({ data, title }) {
  return (
    <div className="viz-card">
      <h3>{title}</h3>
      <BarChart width={600} height={300} data={data}>
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="frequency" fill="#8b5cf6" />
      </BarChart>
    </div>
  );
}

export function TopicRecommendations({ analysis }) {
  const sorted = [...analysis.topicFrequency]
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 5);

  return (
    <div className="recommendations">
      <h3>🎯 Study This First</h3>
      {sorted.map((topic, i) => (
        <div key={i} className="rec-card">
          <span>#{i + 1}</span>
          <h4>{topic.name}</h4>
          <p>{topic.frequency}% of past papers · High priority</p>
        </div>
      ))}
    </div>
  );
}
```

### 3.2 Create `app/pyq-analysis/page.tsx`

```typescript
import { getPYQAnalysis } from "@/lib/pyq-analyzer";
import { PYQPatternViz, TopicRecommendations } from "@/components/PYQWidgets";

export default async function PYQAnalysis() {
  const analysis = await getPYQAnalysis("GTU-CS-DSA");

  return (
    <div className="pyq-dashboard">
      <h1>Past 5 Years Exam Analysis</h1>

      <PYQPatternViz
        data={analysis.topicFrequency}
        title="Topic Appearance Frequency"
      />

      <TopicRecommendations analysis={analysis} />
    </div>
  );
}
```

### 3.3 Load sample PYQ data into Supabase

Run this in the Supabase SQL editor to seed test data:

```sql
INSERT INTO pyq_papers (subject_code, year, unit, topic, marks)
VALUES
  ('GTU-CS-DSA', 2023, 'Unit 4', 'Trees', 15),
  ('GTU-CS-DSA', 2022, 'Unit 4', 'Trees', 15),
  ('GTU-CS-DSA', 2021, 'Unit 2', 'Sorting', 10),
  ('GTU-CS-DSA', 2020, 'Unit 4', 'Trees', 15),
  ('GTU-CS-DSA', 2019, 'Unit 1', 'Arrays', 10);
```

### 3.4 Add PYQ nav link

In your navbar/sidebar, add:

```typescript
<Link href="/pyq-analysis">📊 PYQ Patterns</Link>
```

### 3.5 Verify Phase 2C

- [ ] `/pyq-analysis` page loads
- [ ] Bar chart renders topic frequency correctly
- [ ] Top 5 recommendations display in priority order
- [ ] `npm run build` passes

### 3.6 Commit

```bash
git add -A
git commit -m "feat: add PYQ pattern visualization page and components"
git push origin blackboxai/enhancement-suggestions
```

---

## STEP 4 — Phase 3: Teacher Dashboard & Monetization (after Phase 2C)

> Only start this after Steps 1–3 are fully verified.

### 4.1 Add `institute_licenses` table in Supabase

```sql
CREATE TABLE institute_licenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  institute_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  license_type TEXT DEFAULT 'trial',
  seats INTEGER DEFAULT 30,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);
```

### 4.2 Create teacher signup API

**File**: `app/api/teacher/license/route.ts`

```typescript
export async function POST(req: Request) {
  const { instituteName, contactEmail, seats } = await req.json();

  const { data, error } = await supabase
    .from("institute_licenses")
    .insert({ institute_name: instituteName, contact_email: contactEmail, seats });

  if (error) return Response.json({ error }, { status: 500 });
  return Response.json({ success: true, data });
}
```

### 4.3 Create `app/teacher/dashboard/page.tsx`

```typescript
export default async function TeacherDashboard() {
  // Fetch all students under this institute license
  const students = await getStudentsForInstitute(licenseId);

  return (
    <div>
      <h1>Teacher Dashboard</h1>
      <p>{students.length} students enrolled</p>
      {/* Table of student progress, weak areas, activity */}
    </div>
  );
}
```

### 4.4 Add "For Teachers" nav link

```typescript
<Link href="/teacher/dashboard">👨‍🏫 For Teachers</Link>
```

### 4.5 Verify Phase 3

- [ ] Teacher can sign up with institute name + email
- [ ] License row appears in Supabase `institute_licenses` table
- [ ] Teacher dashboard loads student list
- [ ] `npm run build` passes

### 4.6 Commit

```bash
git add -A
git commit -m "feat: add teacher dashboard and institute license system"
git push origin blackboxai/enhancement-suggestions
```

---

## Quick Reference — File Map

| What | File |
|------|------|
| Chat memory injection | `app/api/chat/route.ts` |
| User profile read/write | `lib/user-profile-json.ts` |
| Student weak areas | `lib/student-memory.ts` |
| Central intelligence loader | `lib/central-intelligence.ts` |
| Analytics engine | `lib/analytics-engine.ts` |
| SRS engine | `lib/srs-engine.ts` |
| Dashboard page | `app/dashboard/page.tsx` |
| Dashboard charts | `components/DashboardCharts.tsx` |
| SRS widget (create this) | `components/SRSWidgets.tsx` |
| PYQ widgets (create this) | `components/PYQWidgets.tsx` |
| PYQ page (create this) | `app/pyq-analysis/page.tsx` |
| Teacher dashboard (create) | `app/teacher/dashboard/page.tsx` |
| Shared types | `lib/types.ts` |

---

## Time Estimates

| Step | Task | Est. Time |
|------|------|-----------|
| 1 | Verify Phase 2A locally | 1 hour |
| 2 | Dashboard real data + SRS widget | 8–10 hours |
| 3 | PYQ visualization page | 6–8 hours |
| 4 | Teacher dashboard + license system | 8–10 hours |
| **Total** | | **~25–30 hours** |

---

## Rules to Follow

- **Never skip verification** — run `npx tsc --noEmit` after every phase
- **Commit after every completed step** — don't batch multiple phases in one commit
- **Never start Phase 3** before 2B and 2C are done and tested
- **Use existing lib/ code** — everything is already written, you're just wiring UI to it
