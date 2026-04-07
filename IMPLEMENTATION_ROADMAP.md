# 🚀 AI Project - Implementation Roadmap

**Project**: GTU Engineering AI Study Companion
**Current Branch**: `blackboxai/enhancement-suggestions`
**Date**: 2026-04-07

---

## ✅ Completed Phases

### Phase 0: Security & Cleanup
- ✅ Removed `passwords.txt` from git history
- ✅ Verified Supabase RLS policies
- ✅ Cleaned up junk files and duplicates
- ✅ TypeScript fixes applied (phantom props, missing props)

### Phase 1: Core Infrastructure (Already Built)
- ✅ Multi-agent system (`agent-router.ts`)
- ✅ RAG pipeline for document analysis
- ✅ SRS (Spaced Repetition System) engine
- ✅ PYQ (Past Year Question) analyzer
- ✅ Student weakness tracking
- ✅ Career module
- ✅ Supabase backend setup

### Phase 2A: Memory Loop (In Progress)
- ⏳ User profile injection into chat messages
- ⏳ Automatic profile updates after conversations
- ⏳ Student learning preferences persistence

### Phase 2B: Dashboard Real Data ✅
**Status**: COMPLETE
**Commits**: `600099e` (2025-04-07)

**Features Implemented**:
- 🔄 SRS Daily Review Widget
  - Shows cards due today
  - Displays next topics to review
  - "Start Review" call-to-action button

- 📊 SRS Summary Stats Card
  - Total cards in system
  - Due today counter
  - Already reviewed today counter

**Files Created**:
- `app/dashboard/SRSWidgets.tsx` - Reusable SRS components
- `app/dashboard/DashboardSRSWrapper.tsx` - Client-side wrapper for event handlers

**Files Updated**:
- `app/dashboard/page.tsx` - Integrated SRS data from `lib/srs-engine.ts`

---

### Phase 2C: PYQ Pattern Visualization ✅
**Status**: COMPLETE
**Commits**: `9065e9b` (2025-04-07)

**Features Implemented**:
- 📈 High-ROI topic identification
  - Shows frequent exam topics
  - Marks distribution by unit
  - "Study this first" recommendations

- 🎯 Topic frequency bar chart
- 📊 Marks breakdown by unit
- 🔍 Exam pattern insights

**Files Created**:
- `app/dashboard/PYQInsights.tsx` - PYQ visualization component

**Files Used**:
- `lib/pyq-patterns.ts` - Pattern extraction
- `lib/pyq-visualization.ts` - Data transformation (includes `preparePYQInsight`)

**Files Updated**:
- `app/dashboard/page.tsx` - Integrated PYQ data rendering

---

## 📋 Next Phases

### Phase 2A: Memory Loop Deep Dive
**Effort**: 2-3 days | **Priority**: HIGH | **Impact**: Makes app feel "alive"

**Goal**: Inject user profile into every chat message so AI remembers student strengths/weaknesses.

**Tasks**:
1. Create `lib/profile-updater.ts` - Fact extraction after AI responses
2. Update `app/api/chat/route.ts`:
   - Load user profile on every request
   - Inject as `[USER_PROFILE]` system prompt
   - Extract profile updates after response
   - Save to Supabase

3. Test: Send 3-5 messages, verify profile updates in Supabase

**Expected Outcome**:
- "The AI knows I struggle with thermodynamics"
- "It remembers I prefer short explanations"
- Personalization across chat sessions

---

### Phase 3: Monetization Gate 🔒
**Effort**: 5-7 days | **Priority**: MEDIUM | **Impact**: Revenue model unlocked

**Goal**: Add Supabase Auth + Teacher Dashboard → Sell institute licenses

**Tasks**:
1. **Supabase Auth Setup**:
   - Email/password authentication
   - Student role vs Teacher role
   - Session management

2. **Teacher Dashboard** (`/teacher`):
   - Upload syllabus + past papers (bulk)
   - Auto-analyze with PYQ engine
   - Class analytics (student progress, weakness heatmap)
   - Batch export reports

3. **Licensing**:
   - Add `subscription_tier` to `profiles` table
   - Check tier in middleware
   - Block premium features for free tier

**Expected Outcome**:
- Entire class analyzed automatically
- Teacher gets insights: "Unit 4 is 80% exam freq, focus here"
- Revenue: Institute pays for `N` student licenses

---

### Phase 4: Advanced Personalization
**Effort**: 3-4 days | **Priority**: MEDIUM

**Tasks**:
1. Adaptive difficulty (adjust problem complexity based on student performance)
2. Learning style detection (visual, text, interactive preference)
3. Schedule optimizer (when to review based on retention curve)

---

## 📊 Current Dashboard Layout
```
┌─────────────────────────────────────────────┐
│  🔄 Spaced Review Queue - X cards due       │
│     Topics: Thermodynamics, Circuits, ...   │
│     [Start Review] ✨                        │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  📊 Your SRS Progress                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ Total: X │ │Due Today │ │Reviewed  │    │
│  └──────────┘ └──────────┘ └──────────┘    │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  📈 Past Year Question Insights              │
│  High-ROI Topics (80%+ exam freq)            │
│  • Unit 4 Thermodynamics                    │
│  • Unit 3 Circuits                          │
│  • Unit 5 Waves                             │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  📚 Learning Velocity & Retention Charts     │
│  (existing DashboardCharts.tsx)              │
└─────────────────────────────────────────────┘
```

---

## 🔧 Key Files Reference

### Core Libraries
| File | Purpose |
|------|---------|
| `lib/srs-engine.ts` | Spaced repetition (SM-2 algorithm) |
| `lib/pyq-patterns.ts` | PYQ extraction & clustering |
| `lib/analytics-engine.ts` | Learning velocity, retention scores |
| `lib/student-memory.ts` | User profile storage |
| `lib/profile-updater.ts` | *TODO: Update profile from chat* |

### Dashboard Components
| File | Purpose |
|------|---------|
| `app/dashboard/page.tsx` | Server-side data loading |
| `app/dashboard/DashboardCharts.tsx` | Analytics visualizations |
| `app/dashboard/SRSWidgets.tsx` | SRS cards display |
| `app/dashboard/DashboardSRSWrapper.tsx` | Client-side SRS wrapper |
| `app/dashboard/PYQInsights.tsx` | PYQ patterns display |

### API Routes
| Route | Purpose |
|-------|---------|
| `POST /api/chat` | Main LLM conversation |
| `GET /api/chat/history` | Fetch chat history |
| `GET /api/pyq/analysis` | Analyze uploaded past papers |
| `POST /api/documents/upload` | Upload study materials |

---

## 🎯 Success Metrics

### Phase 2A (Memory):
- ✅ Profile accuracy: AI correctly identifies 80%+ of student preferences
- ✅ Persistence: Profile updates survive 24+ hours

### Phase 2B (SRS):
- ✅ Showing real due counts from Supabase
- ✅ "Start Review" button navigates to flashcard study UI

### Phase 2C (PYQ):
- ✅ Displaying top 5 frequent topics
- ✅ Marks distribution accurate per unit

### Phase 3 (Monetization):
- ✅ Teachers can sign up and create classes
- ✅ Analytics dashboard shows class-level insights
- ✅ License tier enforcement working

---

## 💾 Git Workflow

**Current Branch**: `blackboxai/enhancement-suggestions`

**Recent Commits**:
```
6082710 docs: add Phase 2 build summary (SRS + PYQ complete)
9065e9b feat: add PYQ pattern visualization to dashboard (Phase 2C)
600099e feat: add SRS daily review widget to dashboard (Phase 2B)
28e5d87 docs: add executive roadmap for project execution
a09238a docs: add today's work summary and completion status
```

**Next Steps**:
1. Implement Phase 2A (Memory Loop)
2. Test locally with `npm run dev`
3. Create PR to `main` with all Phase 2 work
4. After merge, start Phase 3

---

## 🚨 Known Issues & Blockers

### Chart Width Warning
**Issue**: DashboardCharts.tsx recharts warning about width(-1)
**Status**: Non-blocking (aesthetic only)
**Solution**: Verify container minWidth in Tailwind config

### Mock SRS Data
**Current**: `reviewedToday = Math.random() * 5`
**TODO**: Query actual review history from Supabase:
```sql
SELECT COUNT(*) FROM srs_reviews
WHERE user_id = $1
  AND DATE(created_at) = CURRENT_DATE
```

---

## 📝 Implementation Checklists

### Phase 2A Checklist
- [ ] Create `lib/profile-updater.ts`
- [ ] Add profile injection to `/api/chat/route.ts`
- [ ] Test 3-5 conversations
- [ ] Verify Supabase updates
- [ ] Commit & push

### Phase 3 Checklist
- [ ] Setup Supabase Auth (Email)
- [ ] Create UI: Sign up / Login pages
- [ ] Add `role` column to profiles table
- [ ] Create `/teacher` dashboard skeleton
- [ ] Build teacher class upload flow
- [ ] Add analytics queries
- [ ] Test with demo institute account
- [ ] Commit, create PR, merge

---

## 🎓 For GTU Students - What's Next?

Once Phase 3 is live, GTU institutes can:
1. **Upload** GTU syllabus + past 5 years' question papers
2. **Get** instant analysis:
   - "Unit 4 appears in 80% of exams"
   - "Average marks: 8/10 in Unit 2"
   - "3 students struggling with Thermodynamics"
3. **Assign** AI-powered prep paths to batch
4. **Monitor** student progress in real-time

**Revenue Model**: ₹500-2000/student/year per institute

---

## 📞 Questions?

For Phase 2A implementation questions, refer to:
- `lib/student-memory.ts` for profile schema
- `lib/user-profile-json.ts` for storage format
- `app/api/chat/route.ts` current chat flow

---

**Last Updated**: 2026-04-07
**Maintainer**: blackboxai/enhancement-suggestions branch
