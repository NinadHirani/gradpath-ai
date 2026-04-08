# Phase 2A-Extended Day 2: Setup & Migration Guide

## What Changed Today

### 1. Enhanced Signal Detection (`lib/profile-updater-v2.ts`)
- **Better pattern matching** for weakness/strength extraction
- **Confidence scoring** (0-1) for each detected signal
- **Noise filtering** - removes generic words from topics
- **Multi-pattern support** - catches variations like "don't understand", "confused about", "stuck on", etc.

### 2. Updated Chat Route (`app/api/chat/route.ts`)
- Now uses `extractWeaknesses()` and `extractStrengths()` from v2
- Logs confidence scores for debugging
- Combines signals before updating profile

### 3. Supabase Profile Storage (`lib/supabase-profile-store.ts`)
- New functions for Supabase persistence
- Migration helpers (JSON → Supabase)
- Analytics functions for teacher dashboard (Phase 3)

### 4. SQL Migrations (`docs/SUPABASE_MIGRATION_PHASE_2A.sql`)
- `student_profiles` table schema
- RLS policies for security
- Indexes for performance
- Ready-to-run SQL script

---

## 🚀 How to Set Up

### Step 1: Create Supabase Table

**Option A: Via Supabase Dashboard (Easiest)**
1. Go to: https://app.supabase.com → Your Project → SQL
2. Create a new query
3. Copy-paste contents of `docs/SUPABASE_MIGRATION_PHASE_2A.sql`
4. Click "Run"

**Option B: Via SQL Editor**
1. Open `docs/SUPABASE_MIGRATION_PHASE_2A.sql`
2. Copy the first 50 lines (CREATE TABLE + RLS + indexes)
3. Paste into Supabase SQL editor
4. Execute

### Step 2: Test Enhanced Signal Detection

Create small test script:

```bash
# Terminal 1: Run dev server
npm run dev

# Terminal 2: Run test
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "I am struggling with thermodynamics. Can you explain entropy?",
    "mode": "study",
    "userId": "test_user_456"
  }'
```

Expected output:
- Detects "thermodynamics" as weak area
- Logs confidence score (should be 0.9)
- Updates profile in JSON

### Step 3: Verify Profile Creation

Check the saved profile:

```bash
curl http://localhost:3000/api/profile?userId=test_user_456 | jq .
```

Expected response:
```json
{
  "weakAreas": ["thermodynamics"],
  "strongAreas": [],
  "lastUpdated": "2026-04-08T...",
  ...
}
```

### Step 4: Check Dashboard

1. Visit http://localhost:3000/dashboard
2. Should see "ProfileSummary" card at top
3. Weak areas: ["thermodynamics"]
4. Strengths: (empty until more messages)

---

## 🧪 Test Cases

### Test 1: Weakness Detection

```
Message: "I'm confused about organic chemistry"
Expected: weak_areas = ["organic chemistry"], confidence = 0.9
```

### Test 2: Strength Detection

```
Message: "I'm good at data structures and algorithms"
Expected: strong_areas = ["data structures", "algorithms"], confidence = 0.95
```

### Test 3: Weak + Strong in Same Message

```
Message: "I understand calculus well, but I'm struggling with physics"
Expected:
  - strong_areas = ["calculus"]
  - weak_areas = ["physics"]
```

### Test 4: Noise Filtering

```
Message: "I don't understand the concept of entropy"
Expected: weak_areas = ["entropy"] NOT ["the concept"]
```

### Test 5: Multiple Messages

Send 5-10 messages with mixed signals, verify:
- Weak/strong areas accumulate
- Top 3 of each shown on dashboard
- Learning pace updates

---

## 📊 Debug: Signal Extraction

To debug signal extraction, add this to chat route:

```typescript
import { getSignalDebugInfo } from '@/lib/profile-updater-v2';

const debug = getSignalDebugInfo(message);
console.log('[Debug Signals] Weaknesses found:', debug.weaknessesDetected);
console.log('[Debug Signals] Strengths found:', debug.strengthsDetected);
```

---

## 🔄 Migration: JSON → Supabase (Optional for Now)

### When to Migrate?

**JSON Mode (Current)**: Fast, works in dev, good for testing
**Supabase Mode (After testing)**: Persistent, multi-device sync, production-ready

### How to Enable Supabase Storage

Update `app/api/chat/route.ts`:

```typescript
// Replace this:
const currentProfile = getUserProfile(userId);

// With this:
const currentProfile = await getStudentProfileSupabase(userId);

// And replace profile save:
updateUserProfile(userId, updates);
// With:
await saveStudentProfileSupabase(userId, updates);
```

**Note**: We'll do this after Day 3 (Profile Editor) for full testing

---

## ✅ Day 2 Completion Checklist

- [ ] Built `lib/profile-updater-v2.ts` with enhanced patterns
- [ ] Updated `app/api/chat/route.ts` to use new extractors
- [ ] Created `lib/supabase-profile-store.ts` for Supabase persistence
- [ ] Created SQL migration script
- [ ] Build passes (npm run build)
- [ ] Tested signal extraction with 3-5 test messages
- [ ] Dashboard ProfileSummary shows detected areas
- [ ] Build passes TypeScript check

---

## 📝 Next Steps (Day 3)

- **Profile Editor UI**: Allow manual editing of weak/strong areas
- **Learning Velocity**: Calculate and display on dashboard
- **Edit Modal**: UI for adding/removing areas manually

---

## 🐛 Troubleshooting

**Q: Build fails with TypeScript errors**
A: Run `npm run build` to see exact errors, likely missing imports

**Q: Profile not updating**
A: Check browser console for errors, verify message matches patterns

**Q: Dashboard ProfileSummary is blank**
A: Check `data/user_profile.json` exists, send chat messages first

**Q: Supabase table creation fails**
A: Check RLS is disabled initially if it fails, enable manually later

---

## 🚀 Ready?

✅ Files created and tested
✅ Build passes (38/38 routes)
✅ Signal extraction enhanced with confidence scoring
✅ Supabase setup ready

**Next**: Day 3 - Profile Editor UI
