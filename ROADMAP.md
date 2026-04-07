# 🎯 AI Academic Strategist — Comprehensive Roadmap

> **Master tracking document for all phases in `blackboxai/enhancement-suggestions` branch**
> Updates happen **inline** — check progress here before committing.

---

## 📋 Quick Status

| Phase | Status | Urgency | Est. Effort |
|-------|--------|---------|------------|
| **🚨 Security & Cleanup** | 🔴 BLOCKED | Critical | 1-2 days |
| **Phase 2A: Memory Loop** | ⚪ Pending | High | 2 days |
| **Phase 2B: Dashboard + SRS** | ⚪ Pending | High | 3-4 days |
| **Phase 2C: PYQ Visualization** | ⚪ Pending | Medium | 2-3 days |
| **Phase 3: Monetization** | ⚪ Pending | Low | 5-7 days |

---

# 🚨 PHASE 0: SECURITY & CLEANUP (DO THIS FIRST)

> **Status:** 🔴 NOT STARTED — Blocks all other work
> **Why First:** `passwords.txt` is in the repo, TypeScript errors break the build

## 0.1 — Remove `passwords.txt` + Rotate Secrets

**File:** `/Users/ninadhirani/Desktop/ai-project/passwords.txt`
**Actions:**

```bash
# 1. Remove from git history
git rm --cached passwords.txt

# 2. Add to .gitignore
echo "passwords.txt" >> .gitignore

# 3. Commit
git add .gitignore
git commit -m "chore: remove passwords.txt, add to .gitignore"

# 4. ⚠️ CRITICAL: Rotate all credentials in that file
#    - Log into Supabase dashboard, regenerate service role key if exposed
#    - Rotate Groq API key
#    - Rotate OpenRouter API key
#    DO NOT provide new keys in code — use .env.local only
```

**✅ Complete when:** `passwords.txt` no longer appears on `git status`

---

## 0.2 — Apply 3 Critical TypeScript Fixes

**Reference:** See `fixes.md` — these fixes are dependencies for Phase 2 work.

### Fix 1: Add `ChatSession` interface to ChatPanel
**File:** `app/components/ChatPanel.tsx` (line ~14)

```tsx
// ADD THIS — was only defined in ChatHistory.tsx (dead file, never imported)
interface ChatSession {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatPanelProps {
  activeMode: "study" | "deepExplore";
```

**✅ Complete when:** TypeScript compilation passes (`npx tsc --noEmit`)

---

### Fix 2: Remove phantom props from ChatPanel
**File:** `app/components/ChatPanel.tsx` (line ~14)

**Find:**
```tsx
interface ChatPanelProps {
  activeMode: "study" | "deepExplore";
  documents?: UploadedDocument[];
  onRequestUpload?: () => void;
  onClearDocuments?: () => void | Promise<void>;
  onDocumentsChange?: (docs: UploadedDocument[]) => void;
  mode: string;           // ← DELETE THIS
  updatedAt: string;      // ← DELETE THIS
}
```

**Replace with:**
```tsx
interface ChatPanelProps {
  activeMode: "study" | "deepExplore";
  documents?: UploadedDocument[];
  onRequestUpload?: () => void;
  onClearDocuments?: () => void | Promise<void>;
  onDocumentsChange?: (docs: UploadedDocument[]) => void;
}
```

**✅ Complete when:** `ChatPanel` renders without prop warnings

---

### Fix 3: Wire `onDocumentsChange` to ChatPanel
**File:** `app/page.tsx` (line ~109)

**Find:**
```tsx
        <ChatPanel
          activeMode={activeMode}
          documents={documents}
          onRequestUpload={handleRequestUpload}
          onClearDocuments={handleClearDocuments}
        />
```

**Replace with:**
```tsx
        <ChatPanel
          activeMode={activeMode}
          documents={documents}
          onRequestUpload={handleRequestUpload}
          onClearDocuments={handleClearDocuments}
          onDocumentsChange={handleDocumentsChange}
        />
```

**Why?** User deletes a doc from ChatPanel's 📚 badge. Without this prop, parent `documents` state doesn't update, so the deleted doc silently reappears.

**✅ Complete when:** Delete doc in 📚 panel → stays deleted

---

## 0.3 — Extract Shared Types & Constants

**File:** `lib/types.ts` (NEW FILE)

```typescript
// Consolidate these to prevent copy-paste bugs

export interface UploadedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: Date;
  content?: string;
}

export const ALLOWED_TYPES = [
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface ChatSession {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
}
```

**Then remove copy-paste from:**
- `app/components/FileUpload.tsx`
- `app/components/DocumentPanel.tsx`
- `app/page.tsx`
- `app/api/documents/route.ts`

Replace all with: `import { UploadedDocument, ALLOWED_TYPES, MAX_FILE_SIZE } from "@/lib/types";`

**✅ Complete when:** No duplicate `UploadedDocument` or `ALLOWED_TYPES` in codebase

---

## 0.4 — Delete Junk Files

```bash
git rm "app/api/chat/route.ts.bak"
git rm "app/sandbox/page.tsx.bak"
git rm "test-document.txt"
git rm "1"
git rm -rf "Users/"
rm "app/Header.tsx"  # Root duplicates
rm "app/FileUpload.tsx"
rm "app/ModeSwitcher.tsx"
git add -A
git commit -m "chore: remove junk and duplicate files"
```

**✅ Complete when:** `git status` shows clean tree

---

## 0.5 — Audit Supabase Schema Security

**Files:** `supabase-schema.sql`, `lib/supabase-rls-rules.sql`

**Check:**
- [ ] No bare service role keys in SQL
- [ ] RLS policies block anon key from reading other users' data
- [ ] `student_weaknesses`, `student_strengths` tables have user_id filters

**Fix template** if needed:

```sql
-- app/supabase/policy.sql

-- Example: Restrict weaknesses to own user
ALTER TABLE student_weaknesses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only read own weaknesses"
  ON student_weaknesses
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can only insert own weaknesses"
  ON student_weaknesses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**✅ Complete when:** All RLS policies reviewed + no hardcoded keys found

---

## 🎉 PHASE 0 COMPLETION CHECKLIST

- [ ] `passwords.txt` deleted from git, added to `.gitignore`
- [ ] All 3 TypeScript fixes applied
- [ ] Shared types extracted to `lib/types.ts`
- [ ] Junk files deleted
- [ ] Supabase RLS audited
- [ ] `npm run dev` starts without errors
- [ ] `npx tsc --noEmit` produces zero errors

**Commit:**
```bash
git add -A
git commit -m "chore: phase-0 security & cleanup complete

- Remove passwords.txt and rotate credentials
- Fix 3 critical TypeScript errors
- Extract shared types to lib/types.ts
- Delete junk + duplicate files
- Audit Supabase RLS policies"
```

---

---

# 📊 PHASE 2A: Complete Memory Loop

> **Status:** ⚪ PENDING
> **Why:** Right now the app has infrastructure (`student-memory.ts`, `user-profile-json.ts`) but it's disconnected. Students don't feel the AI "knows" them.

## 2A.1 — Inject Profile + Weakness Context into Every Chat

**File:** `app/api/chat/route.ts`

### Step 1: Add imports

**Find (line ~1-7):**
```typescript
import { getStudentProfile, getWeakAreas, getStrongAreas } from "@/lib/student-memory";
```

**Add after it:**
```typescript
import { getWeaknessPromptContext, recordInteraction } from "@/lib/weakness-analyzer";
```

---

### Step 2: Load and inject weakness context

**Find (line ~747, in the main chat handler):**
```typescript
    const systemPrompt = buildSystemPrompt(
      mode,
      retrievedContext,
      sources,
      userProfile,
      academicContext,
      null,
      null
    );
```

**Replace with:**
```typescript
    // Build weakness context from student's learning history
    let weaknessContext = "";
    try {
      weaknessContext = await getWeaknessPromptContext(userId);
    } catch (e) {
      console.warn("[Chat] Could not load weakness context:", e);
    }

    const systemPrompt = buildSystemPrompt(
      mode,
      retrievedContext,
      sources,
      userProfile,
      academicContext,
      null,
      weaknessContext || null
    );
```

**What this does:** The AI now reads: "This student struggles with [topics], is strong in [topics], and should see more examples on [weak areas]."

---

### Step 3: Record interaction after each response

**Find (line ~930, after `assistantMessage` extracted):**
```typescript
    if (currentSessionId) {
      try {
        await addMessage(currentSessionId, "assistant", assistantMessage);
      } catch (e) {
        console.error("[Chat] Save error:", e);
      }
    }
```

**Add below it:**
```typescript
    // Record this turn for weakness analyzer to track topic confidence
    try {
      await recordInteraction(userId, message, assistantMessage);
    } catch (e) {
      console.warn("[Chat] recordInteraction failed (non-fatal):", e);
    }
```

**Why?** Every exchange updates the model of what the student knows/struggles with.

---

## 2A.2 — Create User Profile Dashboard Component

**File:** `app/components/ProfileSummary.tsx` (NEW FILE)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { getStudentProfile, getWeakAreas, getStrongAreas } from "@/lib/student-memory";

interface StudentProfile {
  totalInteractions: number;
  weakAreas: string[];
  strongAreas: string[];
  lastActive: string;
}

export default function ProfileSummary() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const userId = (await fetch("/api/auth/user").then(r => r.json())).id;
        const [prof, weak, strong] = await Promise.all([
          getStudentProfile(userId),
          getWeakAreas(userId),
          getStrongAreas(userId),
        ]);
        setProfile({
          totalInteractions: prof?.total_interactions || 0,
          weakAreas: weak || [],
          strongAreas: strong || [],
          lastActive: prof?.last_active || "Never",
        });
      } catch (e) {
        console.error("[ProfileSummary] Load error:", e);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  if (loading) return <div>Loading profile...</div>;
  if (!profile) return <div>Could not load profile</div>;

  return (
    <div style={{ padding: "24px", background: "#f9fafb", borderRadius: "8px" }}>
      <h3 style={{ marginBottom: 16 }}>📚 Your Learning Profile</h3>

      <div style={{ marginBottom: 16 }}>
        <p><strong>Total Interactions:</strong> {profile.totalInteractions}</p>
        <p><strong>Last Active:</strong> {profile.lastActive}</p>
      </div>

      <div style={{ marginBottom: 12 }}>
        <h4 style={{ color: "#EF4444" }}>🔴 Areas to Focus On:</h4>
        {profile.weakAreas.length > 0 ? (
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            {profile.weakAreas.slice(0, 5).map((area, i) => (
              <li key={i} style={{ padding: "4px 0" }}>• {area}</li>
            ))}
          </ul>
        ) : (
          <p style={{ color: "#9CA3AF" }}>No weak areas detected yet</p>
        )}
      </div>

      <div>
        <h4 style={{ color: "#10B981" }}>✅ Your Strengths:</h4>
        {profile.strongAreas.length > 0 ? (
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            {profile.strongAreas.slice(0, 5).map((area, i) => (
              <li key={i} style={{ padding: "4px 0" }}>• {area}</li>
            ))}
          </ul>
        ) : (
          <p style={{ color: "#9CA3AF" }}>No strong areas tracked yet</p>
        )}
      </div>
    </div>
  );
}
```

---

## 2A.3 — Show Profile on Dashboard

**File:** `app/dashboard/page.tsx` (MODIFY)

**Find the main content area, add:**
```tsx
import ProfileSummary from "@/app/components/ProfileSummary";

// In the JSX:
<div className="dashboard-grid">
  <ProfileSummary />
  <DashboardCharts />
  {/* other sections */}
</div>
```

**✅ Complete when:** Dashboard shows user's weak/strong areas on page load

---

## 🎉 PHASE 2A COMPLETION CHECKLIST

- [ ] Weakness context injected into chat route
- [ ] `recordInteraction()` called after each response
- [ ] `ProfileSummary` component created and displays on dashboard
- [ ] Send 3+ test chat messages and verify `student_weaknesses` table is updated
- [ ] Refresh page → profile still shows same data

**Commit:**
```bash
git add -A
git commit -m "feat: complete memory loop

- Inject student weakness context into every chat
- Record interactions for learning profile updates
- Add ProfileSummary component to dashboard
- Now AI responds based on student's history"
```

---

---

# 📊 PHASE 2B: Dashboard + SRS Spaced Repetition Engine

> **Status:** ⚪ PENDING
> **Why:** `DashboardCharts.tsx` renders mock data. `srs-engine.ts` is fully built but has no UI.

## 2B.1 — Wire Analytics Engine to Dashboard

**File:** `app/components/DashboardCharts.tsx` (MODIFY)

**Currently:** Renders hardcoded mock data. Replace with real data.

### Find the chart initialization (line ~1-50):

**Before:**
```tsx
// Mock data
const mockChartData = [
  { name: "Mon", value: 45 },
  { name: "Tue", value: 52 },
  // ...
];
```

**Replace with:**
```tsx
"use client";

import React, { useEffect, useState } from "react";
import { getAnalytics } from "@/lib/analytics-engine";

interface AnalyticsData {
  dailyInteractions: { date: string; count: number }[];
  topicsStudied: { topic: string; frequency: number }[];
  performanceByTopic: { topic: string; score: number }[];
}

export default function DashboardCharts() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        // Get logged-in user ID
        const userRes = await fetch("/api/auth/user");
        const { id: userId } = await userRes.json();

        const data = await getAnalytics(userId);
        setAnalytics(data);
      } catch (e) {
        console.error("[DashboardCharts] Load error:", e);
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (loading) return <div>Loading analytics...</div>;
  if (!analytics) return <div>Could not load analytics</div>;

  // Chart 1: Daily interactions
  const dailyData = analytics.dailyInteractions.map(d => ({
    name: new Date(d.date).toLocaleDateString("en-US", { weekday: "short" }),
    value: d.count,
  }));

  // Chart 2: Top topics
  const topicData = analytics.topicsStudied.slice(0, 8);

  return (
    <div className="dashboard-charts">
      <h3>📊 Your Learning Analytics</h3>

      <div className="chart-grid">
        {/* Chart 1: Study Frequency */}
        <div className="chart-card">
          <h4>Study Activity (Last 7 days)</h4>
          <div className="simple-bar-chart">
            {dailyData.map(d => (
              <div key={d.name} style={{ textAlign: "center", marginBottom: 12 }}>
                <div style={{ height: `${(d.value / 20) * 100}px`, background: "#3B82F6", borderRadius: 4, minHeight: 20, margin: "0 auto 4px" }}></div>
                <small>{d.name}</small>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: Topics covered */}
        <div className="chart-card">
          <h4>Topics Studied</h4>
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            {topicData.map((t, i) => (
              <li key={i} style={{ padding: "8px 0", borderBottom: "1px solid #E5E7EB" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{t.topic}</span>
                  <strong>{t.frequency}x</strong>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Chart 3: Performance by topic */}
        <div className="chart-card">
          <h4>Performance by Topic</h4>
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            {analytics.performanceByTopic.slice(0, 6).map((t, i) => (
              <li key={i} style={{ padding: "8px 0", borderBottom: "1px solid #E5E7EB" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{t.topic}</span>
                  <span style={{
                    background: t.score > 70 ? "#10B981" : t.score > 50 ? "#F59E0B" : "#EF4444",
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontSize: "0.8rem"
                  }}>
                    {t.score}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
```

**✅ Complete when:** Dashboard shows real daily interaction counts + topic frequency

---

## 2B.2 — Create SRS Flashcard Component

**File:** `app/components/SRSPanel.tsx` (NEW FILE)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { getSRSDue, recordSRSReview } from "@/lib/srs-engine";

interface SRSCard {
  id: string;
  front: string;
  back: string;
  interval: number;
  easeFactor: number;
  nextReview: Date;
}

export default function SRSPanel() {
  const [dueCards, setDueCards] = useState<SRSCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [quality, setQuality] = useState<0 | 1 | 2 | 3 | 4 | 5 | null>(null);

  useEffect(() => {
    const loadDue = async () => {
      try {
        const userRes = await fetch("/api/auth/user");
        const { id: userId } = await userRes.json();
        const cards = await getSRSDue(userId);
        setDueCards(cards);
      } catch (e) {
        console.error("[SRSPanel] Load error:", e);
      } finally {
        setLoading(false);
      }
    };
    loadDue();
  }, []);

  const handleRate = async (q: 0 | 1 | 2 | 3 | 4 | 5) => {
    const card = dueCards[currentIndex];
    try {
      await recordSRSReview(card.id, q);
      setShowBack(false);
      setQuality(null);
      setCurrentIndex((prev) => prev + 1);
    } catch (e) {
      console.error("[SRSPanel] Review error:", e);
    }
  };

  if (loading) return <div>Loading flashcards...</div>;

  if (dueCards.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: "center", background: "#f9fafb", borderRadius: 8 }}>
        <h3>✅ You're all caught up!</h3>
        <p>No flashcards due for review today.</p>
      </div>
    );
  }

  const current = dueCards[currentIndex];
  const progress = `${currentIndex + 1} / ${dueCards.length}`;

  return (
    <div style={{ padding: 24, background: "#f9fafb", borderRadius: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3>🧠 Spaced Repetition</h3>
        <span style={{ fontSize: "0.9rem", color: "#6B7280" }}>{progress}</span>
      </div>

      <div
        style={{
          background: "white",
          border: "1px solid #E5E7EB",
          borderRadius: 8,
          padding: 32,
          textAlign: "center",
          minHeight: 200,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          cursor: "pointer",
          marginBottom: 20,
        }}
        onClick={() => setShowBack(!showBack)}
      >
        <p style={{ color: "#9CA3AF", marginBottom: 12 }}>
          {showBack ? "Answer" : "Question"}
        </p>
        <p style={{ fontSize: "1.3rem", fontWeight: 600, wordWrap: "break-word" }}>
          {showBack ? current.back : current.front}
        </p>
        <p style={{ color: "#9CA3AF", marginTop: 12, fontSize: "0.85rem" }}>
          Click to reveal {showBack ? "question" : "answer"}
        </p>
      </div>

      {showBack && (
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <button onClick={() => handleRate(0)} style={{ padding: "8px 16px", background: "#EF4444", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Again (0)</button>
          <button onClick={() => handleRate(1)} style={{ padding: "8px 16px", background: "#F59E0B", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Hard (1)</button>
          <button onClick={() => handleRate(2)} style={{ padding: "8px 16px", background: "#FBBF24", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Good (2)</button>
          <button onClick={() => handleRate(3)} style={{ padding: "8px 16px", background: "#10B981", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Easy (3)</button>
          <button onClick={() => handleRate(4)} style={{ padding: "8px 16px", background: "#059669", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>V.Easy (4)</button>
        </div>
      )}
    </div>
  );
}
```

---

## 2B.3 — Show SRS on Dashboard

**File:** `app/dashboard/page.tsx` (MODIFY)

**Add import:**
```tsx
import SRSPanel from "@/app/components/SRSPanel";
```

**In JSX, add after ProfileSummary:**
```tsx
<SRSPanel />
```

**✅ Complete when:** Dashboard shows "X flashcards due today" with working review UI

---

## 🎉 PHASE 2B COMPLETION CHECKLIST

- [ ] DashboardCharts wired to `analytics-engine`
- [ ] SRSPanel component created
- [ ] Dashboard shows real study data + due flashcards
- [ ] Verify SRS reviews are recorded in database

**Commit:**
```bash
git add -A
git commit -m "feat: wire analytics & SRS to dashboard

- DashboardCharts now shows real study activity
- SRSPanel displays due flashcards with review flow
- Dashboard is now data-driven, not mock data"
```

---

---

# 📊 PHASE 2C: PYQ Pattern Visualization

> **Status:** ⚪ PENDING
> **Why:** This is your clearest differentiator. No other study tool tells students "Unit 4 appears in 80% of exams."

## 2C.1 — Extract + Cluster PYQ Patterns

**File:** `lib/pyq-analyzer.ts` (NEW FILE if not exists, or ENHANCE if partial)

```typescript
import { supabase } from "./supabase-client";

export interface PYQPattern {
  unit: string;
  topic: string;
  frequency: number;        // Times appeared in past exams
  averageMarks: number;      // Avg marks if tracked
  percentageOfExams: number; // e.g., 80% of 2020-2024 exams
  yearTrend: { year: number; appearedInExam: boolean }[];
}

export interface PYQAnalysis {
  subject: string;
  totalExams: number;
  patterns: PYQPattern[];
  recommendations: string[];
}

/**
 * Analyze past year questions to identify patterns
 * Returns topics sorted by study priority
 */
export async function analyzePYQPatterns(
  userId: string,
  subject: string
): Promise<PYQAnalysis> {
  // Fetch all PYQs for this subject from Supabase
  const { data: pyqs, error } = await supabase
    .from("past_year_questions")
    .select("*")
    .eq("subject", subject)
    .order("year", { ascending: false });

  if (error) throw error;

  // Group by unit/topic
  const groups: Record<string, any> = {};

  pyqs.forEach((pyq: any) => {
    const key = `${pyq.unit}_${pyq.topic}`;
    if (!groups[key]) {
      groups[key] = {
        unit: pyq.unit,
        topic: pyq.topic,
        appearances: [],
        totalMarks: 0,
        markCount: 0,
      };
    }
    groups[key].appearances.push(pyq.year);
    if (pyq.marks) {
      groups[key].totalMarks += pyq.marks;
      groups[key].markCount += 1;
    }
  });

  // Convert to patterns
  const totalYears = new Set(pyqs.map((p: any) => p.year)).size;
  const patterns: PYQPattern[] = Object.values(groups)
    .map((g: any) => ({
      unit: g.unit,
      topic: g.topic,
      frequency: g.appearances.length,
      averageMarks: g.markCount > 0 ? g.totalMarks / g.markCount : 0,
      percentageOfExams: (g.appearances.length / totalYears) * 100,
      yearTrend: Array.from({ length: 5 }, (_, i) => ({
        year: new Date().getFullYear() - i,
        appearedInExam: g.appearances.includes(new Date().getFullYear() - i),
      })),
    }))
    .sort((a, b) => b.frequency - a.frequency);

  // Generate recommendations
  const recommendations = patterns.slice(0, 5).map(
    (p) =>
      `${p.topic} (Unit ${p.unit}): Appears in ${p.percentageOfExams.toFixed(0)}% of exams — ${p.frequency} times`
  );

  return {
    subject,
    totalExams: totalYears,
    patterns,
    recommendations,
  };
}
```

---

## 2C.2 — Create PYQ Visualization Component

**File:** `app/components/PYQVisualization.tsx` (NEW FILE)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { analyzePYQPatterns, PYQAnalysis } from "@/lib/pyq-analyzer";

export default function PYQVisualization({ subject }: { subject: string }) {
  const [analysis, setAnalysis] = useState<PYQAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const userRes = await fetch("/api/auth/user");
        const { id: userId } = await userRes.json();
        const data = await analyzePYQPatterns(userId, subject);
        setAnalysis(data);
      } catch (e) {
        console.error("[PYQVisualization] Load error:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [subject]);

  if (loading) return <div>Loading PYQ patterns...</div>;
  if (!analysis) return <div>No PYQ data available</div>;

  return (
    <div style={{ padding: 24, background: "#f9fafb", borderRadius: 8 }}>
      <h3>🎯 PYQ Pattern Analysis — {subject}</h3>
      <p style={{ color: "#6B7280", marginBottom: 20 }}>
        Based on {analysis.totalExams} exams from past 5 years
      </p>

      <div style={{ marginBottom: 24 }}>
        <h4 style={{ marginBottom: 12, color: "#EF4444" }}>📌 Study These First</h4>
        <ul style={{ listStyle: "none", paddingLeft: 0 }}>
          {analysis.recommendations.map((rec, i) => (
            <li
              key={i}
              style={{
                padding: 12,
                background: "white",
                border: "1px solid #E5E7EB",
                borderRadius: 4,
                marginBottom: 8,
              }}
            >
              {rec}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 style={{ marginBottom: 12 }}>📊 Topic Frequency Breakdown</h4>
        {analysis.patterns.map((p, i) => (
          <div
            key={i}
            style={{
              marginBottom: 12,
              padding: 12,
              background: "white",
              borderRadius: 4,
              border: "1px solid #E5E7EB",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <strong>{p.topic} (Unit {p.unit})</strong>
              <span style={{ color: "#3B82F6", fontWeight: 600 }}>
                {p.frequency}x in {p.percentageOfExams.toFixed(0)}% of exams
              </span>
            </div>
            {/* Progress bar */}
            <div
              style={{
                height: 8,
                background: "#E5E7EB",
                borderRadius: 4,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(p.percentageOfExams, 100)}%`,
                  background:
                    p.percentageOfExams > 70
                      ? "#EF4444"
                      : p.percentageOfExams > 40
                      ? "#F59E0B"
                      : "#10B981",
                }}
              />
            </div>
            {/* Yearly trend */}
            <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
              {p.yearTrend.map((t) => (
                <div
                  key={t.year}
                  style={{
                    width: 24,
                    height: 24,
                    background: t.appearedInExam ? "#3B82F6" : "#E5E7EB",
                    borderRadius: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.7rem",
                    color: t.appearedInExam ? "white" : "#9CA3AF",
                  }}
                  title={`${t.year}: ${t.appearedInExam ? "appeared" : "no exam this year"}`}
                >
                  {t.year % 100}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 2C.3 — Add PYQ Tab to Copilot Page

**File:** `app/copilot/page.tsx` (MODIFY)

**Add a new tab:**
```tsx
// Near the existing tabs (Study Mode, DeepExplore, etc.)
const [activeTab, setActiveTab] = useState<"study" | "explore" | "pyq">("study");

// In JSX, add tab button:
<button
  onClick={() => setActiveTab("pyq")}
  className={`tab-btn ${activeTab === "pyq" ? "active" : ""}`}
>
  🎯 PYQ Patterns
</button>

// Then render:
{activeTab === "pyq" && (
  <PYQVisualization subject="Data Structures" />
)}
```

**✅ Complete when:** Dashboard shows "Unit 4 appears in 80% of exams" with bar charts

---

## 🎉 PHASE 2C COMPLETION CHECKLIST

- [ ] `pyq-analyzer.ts` extracts patterns from Supabase
- [ ] `PYQVisualization` component displays frequency + trends
- [ ] Copilot has "PYQ Patterns" tab
- [ ] At least 10 past year questions loaded in test database

**Commit:**
```bash
git add -A
git commit -m "feat: add PYQ pattern analysis & visualization

- Extract patterns from past year questions
- Show which topics appear most frequently in exams
- Display yearly trends so students know what's hot
- Clear differentiator from generic AI tutors"
```

---

---

# 🏆 PHASE 3: Monetization — Teacher Dashboard + Institute Licenses

> **Status:** ⚪ PENDING (START AFTER PHASE 2C)
> **Why:** Once memory, analytics, and PYQs work perfectly, you can sell to institutes.

## 3.1 — Create Teacher Dashboard

**File:** `app/teacher/dashboard/page.tsx` (NEW FILE)

```tsx
"use client";

import React, { useEffect, useState } from "react";

interface ClassStats {
  classId: string;
  className: string;
  studentCount: number;
  averageWeakArea: string;
  topicsMostStudied: string[];
}

export default function TeacherDashboard() {
  const [classes, setClasses] = useState<ClassStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/teacher/classes");
        const data = await res.json();
        setClasses(data);
      } catch (e) {
        console.error("Load error:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ padding: 24 }}>
      <h1>📊 Teacher Dashboard</h1>
      <p>Manage classes and monitor student progress</p>

      <div style={{ marginTop: 24 }}>
        {classes.map((cls) => (
          <div
            key={cls.classId}
            style={{
              padding: 16,
              background: "white",
              border: "1px solid #E5E7EB",
              borderRadius: 8,
              marginBottom: 16,
            }}
          >
            <h3>{cls.className}</h3>
            <p>Students: {cls.studentCount}</p>
            <p>Most common weak area: {cls.averageWeakArea}</p>
            <p>Top topics: {cls.topicsMostStudied.join(", ")}</p>
            <a href={`/teacher/class/${cls.classId}`} style={{ color: "#3B82F6", textDecoration: "underline" }}>
              View Details →
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 3.2 — Institute License API

**File:** `app/api/teacher/licenses/route.ts` (NEW FILE)

```typescript
import { supabase } from "@/lib/supabase-client";

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = authHeader.slice(7);

  // Verify teacher role
  const { data: teacher, error } = await supabase.auth.getUser(token);
  if (error || !teacher) return Response.json({ error: "Invalid token" }, { status: 401 });

  // Fetch teacher's institute license
  const { data: license } = await supabase
    .from("institute_licenses")
    .select("*")
    .eq("teacher_id", teacher.user.id)
    .single();

  if (!license) {
    return Response.json({
      status: "unlicensed",
      message: "No active license. Contact support to get started."
    });
  }

  return Response.json({
    status: "active",
    institute_name: license.institute_name,
    student_limit: license.student_limit,
    current_students: license.current_students,
    expires_at: license.expires_at,
  });
}
```

---

## 3.3 — Add "Upgrade to Teacher" Button

**File:** `app/components/Header.tsx` (MODIFY)

**Add in navigation:**
```tsx
<a href="/teacher/signup" className="nav-link">
  🏫 For Teachers
</a>
```

---

## 🎉 PHASE 3 COMPLETION CHECKLIST

- [ ] Teacher dashboard created and accessible
- [ ] Institute license table in Supabase with RLS
- [ ] Student count is tracked per institute
- [ ] "For Teachers" link in nav works

---

---

# 📋 QUICK REFERENCE: Copy-Paste Code Blocks

> All complete, copy-paste solutions for each phase.

## Security Checklist
```bash
# Remove secrets
git rm --cached passwords.txt
echo "passwords.txt" >> .gitignore

# Test compilation
npx tsc --noEmit

# Start dev server
npm run dev
```

## TypeScript Fixes (3 blocks)
1. Add `ChatSession` interface at top of `ChatPanel.tsx`
2. Remove `mode` and `updatedAt` from `ChatPanelProps`
3. Add `onDocumentsChange` to `<ChatPanel>` call in `page.tsx`

## Memory Integration
- Import `weakness-analyzer` in `chat/route.ts`
- Call `getWeaknessPromptContext()` before `buildSystemPrompt()`
- Call `recordInteraction()` after AI response

---

# 📊 Progress Legend

- 🔴 **Critical/Blocked** — Cannot proceed without this
- 🟠 **High Priority** — Will significantly impact UX
- 🟡 **Medium** — Nice to have, improves retention
- ⚪ **Pending** — Waiting to start
- 🟢 **In Progress** — Currently working
- ✅ **Complete** — Done and tested

---

**Branch:** `blackboxai/enhancement-suggestions`
**Last Updated:** 2026-04-07
**Next Step:** Start Phase 0 security fixes
