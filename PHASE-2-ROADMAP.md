# Phase 2: Personalization & Persistence Layer 🧠

> **Status**: Ready to implement
> **Estimated Scope**: 2-4 weeks of focused development
> **Goal**: Make the AI feel like it **knows the student** across conversations

---

## Current State

You have all the infrastructure but none of it is meaningfully surfaced:
- ✅ `user-profile-json.ts` — written & ready
- ✅ `student-memory.ts` — written & ready
- ✅ `weakness-analyzer.ts` — written & ready
- ✅ `analytics-engine.ts` — written & ready
- ✅ `srs-engine.ts` — written & ready (spaced repetition logic complete)
- ❌ **Chat route doesn't inject this into conversations**
- ❌ **Dashboard renders mock data, not real analytics**
- ❌ **No UI for SRS flashcards due today**

---

## Phase 2A: Complete the Memory Loop (Priority: 🔴 CRITICAL)

### What it does
Every time a student chats, the AI loads their profile, remembers their weak areas, and after responding, updates what it learned about them.

**Impact**: Turns a stateless chatbot into a persistent tutor.

### Implementation Steps

#### Step 1: Inject User Profile into Chat
**File**: `app/api/chat/route.ts`

```typescript
// BEFORE: Chat route doesn't load user profile
export async function POST(req: Request) {
  const { messages } = await req.json();
  // Just talks without context
}

// AFTER: Inject memory into system prompt
export async function POST(req: Request) {
  const { messages, userId = DEFAULT_USER_ID } = await req.json();

  // Load student memory
  const userProfile = await loadUserProfileJson(userId);
  const studentMemory = await getStudentMemory(userId);

  // Inject as system prompt context
  const systemPrompt = `
    You are an AI tutor for a GTU engineering student.

    [USER_PROFILE]
    ${JSON.stringify(userProfile, null, 2)}

    [STUDENT_MEMORY - Recent Learning Context]
    Weak areas: ${studentMemory.weakAreas.join(", ")}
    Strong areas: ${studentMemory.strongAreas.join(", ")}
    Recent study topics: ${studentMemory.recentTopics.join(", ")}

    Focus on reinforcing weak areas while maintaining momentum in strengths.
  `;

  // Call Groq/your LLM with enhanced system prompt
  const response = await callLLM({
    messages,
    system: systemPrompt,
  });

  // After getting response, extract facts
  await updateUserProfileFromResponse(userId, response);

  return response;
}
```

**Checklist**:
- [ ] Import `loadUserProfileJson` from `lib/user-profile-json.ts`
- [ ] Import `getStudentMemory` from `lib/student-memory.ts`
- [ ] Parse LLM response for learning signals (topics mentioned, concepts explained)
- [ ] Call `updateUserProfileFromResponse()` after each chat
- [ ] Test: Load the app, chat about a topic, see weak areas update
- **Time**: 4-6 hours

---

#### Step 2: Lightweight Fact-Extraction Pass
**File**: `lib/profile-updater.ts` (NEW)

After the AI responds, extract what the student learned:

```typescript
export async function updateUserProfileFromResponse(
  userId: string,
  aiResponse: string
) {
  // Extract topics mentioned in response
  const topicPattern = /(?:studying|learning|topic|concept|chapter)\s+([A-Za-z0-9\s]+)/gi;
  const mentionedTopics = [...aiResponse.matchAll(topicPattern)].map(m => m[1].trim());

  // Simple sentiment: if explanation was detailed, mark as strength; if asked Q, mark as weak
  const weakSignals = aiResponse.includes("might find this confusing")
    ? extractTopicsFromContext(aiResponse)
    : [];

  // Update profile
  const profile = await loadUserProfileJson(userId);
  profile.recentTopics = [...new Set([...profile.recentTopics, ...mentionedTopics])].slice(-10);
  profile.weakAreas = [...new Set([...profile.weakAreas, ...weakSignals])].slice(-5);

  await saveUserProfileJson(userId, profile);
}
```

**Checklist**:
- [ ] Create `lib/profile-updater.ts`
- [ ] Implement fact extraction (start simple, can be improved with ML later)
- [ ] Test updating profile after 3-4 conversations
- **Time**: 2-3 hours

---

### Validation Checklist for Phase 2A
- [ ] Load the app, ask about "thermodynamics"
- [ ] Close and reopen the app
- [ ] Verify the AI mentions thermodynamics naturally in next conversation
- [ ] Open Supabase UI and confirm `user_profiles` table updated
- Time to complete: **6-8 hours**

---

## Phase 2B: Wire Dashboard to Real Data (Priority: 🟠 HIGH)

### Current State
`DashboardCharts.tsx` is 24KB but renders hardcoded mock data:
```typescript
data: [
  { name: "Week 1", retention: 65 },
  { name: "Week 2", retention: 72 },
  // fake data
]
```

### What to Build

#### 2B.1: Connect Analytics Engine
**File**: `app/dashboard/page.tsx`

```typescript
import { getWeaknessAnalysis } from "@/lib/weakness-analyzer";
import { calculateStudentMetrics } from "@/lib/analytics-engine";

export default async function Dashboard() {
  const userId = DEFAULT_USER_ID; // Later: get from auth

  // Pull real data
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

**Checklist**:
- [ ] Update `app/dashboard/page.tsx` to load real data from analytics engines
- [ ] Replace all mock data in `DashboardCharts.tsx`
- [ ] Test: Upload 5 PDFs, see retention graph update
- **Time**: 4-5 hours

---

#### 2B.2: Surface SRS Flashcards
**File**: `app/dashboard/page.tsx` + `components/SRSWidgets.tsx` (NEW)

Add a widget showing "3 flashcards due today":

```typescript
<SRSDueCard
  cardsDue={srsReview.count}
  nextReview={srsReview.nextCardAt}
  onStartReview={() => navigate('/study/flashcards')}
/>
```

Implement `SRSWidgets.tsx`:
```typescript
export function SRSDueCard({ cardsDue, nextReview, onStartReview }) {
  return (
    <div className="srs-card elevation">
      <div className="icon">🔄</div>
      <h3>{cardsDue} Ready to Review</h3>
      <p className="meta">Next: {formatTime(nextReview)}</p>
      <button onClick={onStartReview}>Start Review</button>
    </div>
  );
}
```

**Checklist**:
- [ ] Create `components/SRSWidgets.tsx`
- [ ] Query `cards_due_today` from `srs-engine`
- [ ] Add to dashboard layout
- [ ] Test: Generate flashcards, see count update
- **Time**: 3-4 hours

---

### Validation Checklist for Phase 2B
- [ ] Dashboard loads without errors
- [ ] Retention graph shows real data (not mock)
- [ ] "X cards due today" widget appears
- [ ] Clicking "Start Review" navigates correctly
- **Time to complete**: **8-10 hours**

---

## Phase 2C: PYQ Pattern Visualization (Priority: 🟠 HIGH)

### Current Gap
You have **extraction + clustering** logic built, but students never see:
- ❌ "Unit 4 appeared in 80% of past 5 years of exams"
- ❌ "These 5 topics are high-risk — appear in every paper"
- ❌ Topic frequency bar chart
- ❌ Marks distribution by unit
- ❌ Plain-language "Study this first" recommendation

### What to Build

#### 2C.1: PYQ Analysis Page
**File**: `app/pyq-analysis/page.tsx` (NEW)

```typescript
import { getPYQAnalysis } from "@/lib/pyq-analyzer";
import { PYQPatternViz, MarksDistribution, TopicRecommendations } from "@/components/PYQWidgets";

export default async function PYQAnalysis() {
  const analysis = await getPYQAnalysis("GTU-CS-DSA"); // syllabus ID

  return (
    <div className="pyq-dashboard">
      <h1>Past 5 Years Paper Analysis: Data Structures</h1>

      {/* Topic Frequency Bar Chart */}
      <PYQPatternViz
        data={analysis.topicFrequency}
        title="Topic Appearance Frequency"
      />
      {/* Shows: Unit 1: 100%, Unit 2: 80%, Unit 4: 95%, etc. */}

      {/* Marks by Topic */}
      <MarksDistribution
        data={analysis.marksPerTopic}
        title="Average Marks Per Topic"
      />
      {/* Shows where to focus: 15 marks for Unit 4, 10 for Unit 2, etc. */}

      {/* AI Recommendation */}
      <TopicRecommendations
        analysis={analysis}
        onSelectTopic={(topic) => navigate(`/copilot?topic=${topic}`)}
      />
      {/* AI says: "Study Unit 4 first (95% frequency, 15 marks average)" */}
    </div>
  );
}
```

#### 2C.2: Create PYQ Widgets
**File**: `components/PYQWidgets.tsx` (NEW)

```typescript
import { BarChart, PieChart } from "recharts";

export function PYQPatternViz({ data, title }) {
  return (
    <div className="viz-card">
      <h3>{title}</h3>
      <BarChart width={600} height={300} data={data}>
        <Bar dataKey="frequency" fill="#8b5cf6" />
      </BarChart>
    </div>
  );
}

export function TopicRecommendations({ analysis }) {
  const recommendations = generateRecommendations(analysis);

  return (
    <div className="recommendations">
      <h3>🎯 Study Roadmap (AI-Curated)</h3>
      {recommendations.map((rec, i) => (
        <div key={i} className="rec-card">
          <span className="rank">#{i+1}</span>
          <h4>{rec.topic}</h4>
          <p>{rec.frequency}% frequency • {rec.avgMarks} avg marks</p>
          <p className="reason">{rec.aiExplanation}</p>
        </div>
      ))}
    </div>
  );
}

function generateRecommendations(analysis) {
  // Sort by frequency x marks
  return analysis.topicFrequency
    .map(t => ({
      topic: t.name,
      frequency: t.frequency,
      avgMarks: analysis.marksPerTopic[t.name],
      aiExplanation: `This appears in ${t.frequency}% of papers. High priority.`,
    }))
    .sort((a, b) => (b.frequency * b.avgMarks) - (a.frequency * a.avgMarks))
    .slice(0, 5);
}
```

**Checklist**:
- [ ] Create `components/PYQWidgets.tsx`
- [ ] Add route `/pyq-analysis`
- [ ] Wire to existing `pyq-analyzer.ts` logic
- [ ] Test with GTU past papers (if available)
- **Time**: 5-6 hours

---

### Validation Checklist for Phase 2C
- [ ] PYQ analysis page loads
- [ ] Topic frequency bar chart renders correctly
- [ ] AI recommendations appear in order of importance
- [ ] Clicking a topic → navigates to Copilot with context
- **Time to complete**: **6-8 hours**

---

## Phase 2 Summary

| Task | Time | Priority | What It Enables |
|------|------|----------|-----------------|
| 2A: Memory Loop | 6-8h | 🔴 CRITICAL | AI remembers student across sessions |
| 2B: Dashboard + SRS | 8-10h | 🟠 HIGH | Real retention tracking, study queue |
| 2C: PYQ Visualization | 6-8h | 🟠 HIGH | Unique differentiator vs ChatGPT |
| **Total** | **20-26h** | — | **Functional MVP for launch** |

---

## Success Criteria

After Phase 2, a student using your app should:
1. ✅ Chat about a topic
2. ✅ Close the app
3. ✅ Reopen it 1 week later
4. ✅ See the AI reference what they studied before
5. ✅ See daily flashcards to review
6. ✅ See the top 5 exam-critical topics based on past papers
7. ✅ Feel like the app is **their personal AI tutor**, not ChatGPT

---

## Files to Create/Modify

**New Files**:
- [ ] `lib/profile-updater.ts`
- [ ] `components/SRSWidgets.tsx`
- [ ] `components/PYQWidgets.tsx`
- [ ] `app/pyq-analysis/page.tsx`

**Modified Files**:
- [ ] `app/api/chat/route.ts` — Inject user profile
- [ ] `app/dashboard/page.tsx` — Load real data
- [ ] `components/DashboardCharts.tsx` — Remove mock data

---

## Next Phase

After Phase 2 is complete → See `PHASE-3-MONETIZATION.md`

Phase 3 adds **Supabase Auth** + **Teacher Dashboard**, unlocking institute licenses as revenue.

---

## Developer Notes

- **Use existing code**: Everything in `lib/` is already written — just wire it to the UI
- **Iterative approach**: Start with 2A (highest ROI), then 2B, then 2C
- **Testing**: Each sub-phase has a validation checklist — verify before moving on
- **Remember**: This is the **gap between infrastructure and user experience** — none of this requires new algorithms, just UI + routing
