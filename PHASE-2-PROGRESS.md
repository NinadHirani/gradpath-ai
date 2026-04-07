# Phase 2: Personalization & Persistence Layer

**Current Status:** Phase 2B ✅ | Phase 2C 🚀 In Progress

---

## Phase 2A: Complete the Memory Loop
**Status:** ✅ Infrastructure exists (deferred - memory system partially implemented)

**What:** User profiles and memory storage exist but not fully surfaced.
- `user-profile-json.ts` - profile management ✓
- `student-memory.ts` - interaction history ✓
- Chat route - needs full profile injection (TODO: Phase 2A-Extended)

**Timeline:** 2-3 days
**Effort:** Medium

---

## Phase 2B: Dashboard Real Data
**Status:** ✅ COMPLETE (Commit: 600099e)

**What we built:**
1. ✅ `SRSWidgets.tsx` - Presentational components for SRS display
   - `SRSDueCard` - shows cards due today + next topics
   - `SRSSummaryStats` - total cards, due, reviewed
   - Automatic time-until formatting

2. ✅ `DashboardSRSWrapper.tsx` - Client wrapper for event handling
   - Handles "Start Review" button click
   - Bridges Server ↔ Client boundaries
   - No event handlers in Server props

3. ✅ `app/dashboard/page.tsx` - Updated to wire SRS data
   - Calls `getDueReviews(userId)` from SRS engine
   - Extracts topic names, next review times
   - Passes clean data to client components

4. ✅ TypeScript validation & Build passed

**Key Pattern:** Server loads data → passes props to Client Components (no handlers in sever props)

**Next Steps:** Add real SRS data from Supabase (currently mocked):
```typescript
// TODO: Replace with real query
const totalSRSCards = Math.max(cardsDueToday + 10, cardsDueToday); // Mock
const reviewedToday = Math.floor(Math.random() * 5); // Mock
```

---

## Phase 2C: PYQ Pattern Visualization
**Status:** 🚀 Starting Now

### Goal
Surface past year question (PYQ) patterns that students *don't get from ChatGPT*:
- **Unit frequency** - "Unit 4 appeared in 80% of exams"
- **Marks distribution** - "Unit 2 questions avg 15 marks"
- **Trend analysis** - "Appeared 3 years in a row, then skipped last year"
- **AI insight** - "Study this unit first - highest ROI"

### Architecture

**Existing pieces:**
- `lib/pyq-engine.ts` - extraction + clustering ✓
- `app/api/pyq/*` - API routes for analysis ✓
- `lib/weakness-analyzer.ts` - connects to weak topics ✓

**To build:**
1. **PYQPatterns component** - visualize frequency + marks
2. **Insight card** - "Study plan" recommendation
3. **Unit heatmap** - color-coded difficulty / frequency grid
4. **Wire to dashboard** - show top 3 recommended units

### Implementation Steps

#### Step 1: Create `lib/pyq-visualization.ts`
Helper functions to prepare PYQ data for React:
```typescript
- aggregateByUnit() → { unit, count, marks, trend }
- calculatePriority() → { score, reason }
- formatRecommendation() → { text, emoji }
```

#### Step 2: Create `app/dashboard/PYQInsights.tsx`
Client component displaying:
- Top 3 units by frequency + priority
- Marks breakdown graph
- "Study this first" recommendation from AI

#### Step 3: Update `app/dashboard/page.tsx`
- Call `getPYQPatterns(userId, subject)`
- Pass to `PYQInsights` component
- Display below SRS widget

#### Step 4: API integration
Create `/api/pyq/patterns` route:
```
GET /api/pyq/patterns?userId=X&subject=Mathematics
→ { units: [{id, name, frequency, marks, trend}], topPriority }
```

### Wireframe
```
┌─────────────────────────────────┐
│  🔄 Spaced Review Queue         │  ← Phase 2B (done)
│  3 cards due | Topics: Units... │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│  📊 Your SRS Progress           │  ← Phase 2B (done)
│  [Cards] [Due] [Reviewed]       │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│  🎯 Past Year Questions Insight │  ← Phase 2C (new)
│                                 │
│  Priority Study Units:          │
│  1. Unit 4: 80% frequency       │
│  2. Unit 2: 15 marks avg        │
│  3. Unit 1: Rising trend        │
│                                 │
│  💡 "Unit 4 is the highest ROI" │
└─────────────────────────────────┘

[Analytics Charts Below]
```

### Files to Create/Modify

| File | Status | Notes |
|------|--------|-------|
| `lib/pyq-visualization.ts` | 📝 Create | Aggregation helpers |
| `app/dashboard/PYQInsights.tsx` | 📝 Create | Visual components |
| `app/api/pyq/patterns` | 📝 Create | API endpoint |
| `app/dashboard/page.tsx` | ✏️ Update | Wire PYQ data |

---

## Phase 2 Timeline & Effort
- **Phase 2A:** 2-3 days (infrastructure exists, needs wiring)
- **Phase 2B:** ✅ 4 hours (DONE)
- **Phase 2C:** 6-8 hours (depends on data complexity)

**Total Phase 2:** ~2-3 weeks for full personalization layer

---

## Phase 3: Monetization Gate
**Next phase after Phase 2C complete**

- Supabase Auth integration
- Teacher dashboard (institute licenses)
- Syllabus + PYQ upload for batch analysis
- Revenue model: Per-institute license

---

## How to Track Progress

Use this MD as the source of truth:
- ✅ = Completed & tested
- 🚀 = In progress
- 📝 = To be created
- ✏️ = To be modified
- 🔄 = Deferred/revisit

Update after each phase milestone.

---

## Running Code

### Current branch
```bash
git branch
# → blackboxai/enhancement-suggestions
```

### Build status
```bash
npm run build  # ✅ Passed
npm run dev    # To test locally
```

### Last commits
```
600099e feat: add SRS daily review widget to dashboard (Phase 2B)
```

---

## Next Command
Start Phase 2C implementation:
```bash
# Step 1: Create visualization helpers
# Create lib/pyq-visualization.ts

# Step 2: Create insights component
# Create app/dashboard/PYQInsights.tsx

# Step 3: Wire to dashboard
# Update app/dashboard/page.tsx
```
