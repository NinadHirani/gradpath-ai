# Phase 2A: Memory Loop - Implementation Guide

## 🎯 Objective
Inject user profile into every chat message so the AI remembers student strengths/weaknesses across sessions. This makes the app feel "alive" and personalized.

## 📋 Step-by-Step Implementation

### Step 1: Create Profile Updater (`lib/profile-updater.ts`)

```typescript
import { supabase } from './supabase';
import type { UserProfile } from './types';

/**
 * Extract learnable facts from AI response
 * Examples:
 *  - "Student prefers short explanations"
 *  - "Struggles with thermodynamics"
 *  - "Prefers visual diagrams"
 */
export async function extractProfileUpdates(
  userId: string,
  userMessage: string,
  aiResponse: string,
): Promise<Partial<UserProfile>> {
  // Use Claude to analyze the exchange
  // Extract: topics, learning style, difficulty preference, etc.

  const facts = {
    topicsInterested: [],
    weaknesses: [],
    strengths: [],
    learningStyle: '',
    preferredExplanationType: '',
    lastUpdated: new Date().toISOString(),
  };

  return facts;
}

/**
 * Merge new facts with existing profile
 */
export async function updateUserProfile(
  userId: string,
  newFacts: Partial<UserProfile>,
): Promise<UserProfile> {
  // Load current profile
  const { data: current } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  // Merge with new facts
  const updated = {
    ...current,
    ...newFacts,
    lastUpdated: new Date().toISOString(),
  };

  // Save back to Supabase
  await supabase
    .from('user_profiles')
    .upsert(updated);

  return updated;
}
```

### Step 2: Update Chat Route (`app/api/chat/route.ts`)

**Before** (current):
```typescript
export async function POST(request: Request) {
  const { messages } = await request.json();

  const response = await Claude.messages.create({
    model: 'claude-opus-4-6',
    system: 'You are a helpful AI tutor...',
    messages,
  });

  return response;
}
```

**After** (with memory loop):
```typescript
import { getStudentProfile } from '@/lib/student-memory';
import { extractProfileUpdates, updateUserProfile } from '@/lib/profile-updater';

export async function POST(request: Request) {
  const { messages, userId } = await request.json();

  // ✨ STEP 1: Load user profile
  const userProfile = await getStudentProfile(userId);

  // ✨ STEP 2: Inject profile into system prompt
  const systemPrompt = `You are a helpful AI tutor for GTU engineering students.

[USER_PROFILE]
${JSON.stringify(userProfile, null, 2)}

Use this profile to personalize your explanations:
- If they struggle with thermodynamics, use simpler analogies
- If they prefer visual explanations, describe diagrams
- If they prefer concise answers, keep explanations short
[/USER_PROFILE]

Continue with your helpful tutor instructions...`;

  const response = await Claude.messages.create({
    model: 'claude-opus-4-6',
    system: systemPrompt,
    messages,
  });

  // ✨ STEP 3: Extract learnable facts from this exchange
  const lastUserMessage = messages[messages.length - 1].content;
  const aiResponse = response.content[0].text;

  const updates = await extractProfileUpdates(
    userId,
    lastUserMessage,
    aiResponse,
  );

  // ✨ STEP 4: Update profile in Supabase
  await updateUserProfile(userId, updates);

  return response;
}
```

### Step 3: Test the Memory Loop

**Test Case 1: Student reveals struggle**
```
User: "I don't understand thermodynamics at all"
AI: [responds with extra-simple explanation]
Profile Update: weaknesses = ['thermodynamics']
```

**Test Case 2: Student reveals preference**
```
User: "Can you give me just the formula, nothing else?"
AI: [next response is formula-only]
Profile Update: preferredExplanationType = 'formulas-only'
```

**Test Case 3: Persistence across sessions**
```
Session 1: User says "I prefer visual explanations"
Session 2: [New conversation starts]
AI: [automatically includes more visual descriptions]
✅ SUCCESS: Profile persisted and used
```

### Step 4: Verify Supabase Updates

```sql
-- Check that profiles are being updated
SELECT user_id, topics_interested, weaknesses, preferred_explanation_type, last_updated
FROM user_profiles
WHERE user_id = 'anonymous'
ORDER BY last_updated DESC;
```

## 🔧 Integration Points

| File | Change |
|------|--------|
| `lib/student-memory.ts` | Already exists - read `user_profiles` table |
| `lib/profile-updater.ts` | **NEW** - extract & update |
| `app/api/chat/route.ts` | **UPDATE** - inject profile, extract facts |
| `lib/types.ts` | **CHECK** - ensure `UserProfile` type is complete |

## 📊 Expected Result

### Before (No Memory):
```
User: "Explain thermodynamics"
AI: [generic textbook explanation, 500 words]

User: "I can learn better if you use analogies"
AI: [continues with textbook style, doesn't remember]
```

### After (With Memory):
```
User: "Explain thermodynamics"
AI: [textbook explanation, 500 words]

User: "I can learn better if you use analogies"
AI: [includes this in profile]

User: [new session] "Explain entropy"
AI: [automatically uses analogies] ✨
```

## ⏱️ Effort Breakdown
- Create `profile-updater.ts`: 45 min
- Update `chat/route.ts`: 30 min
- Test locally: 30 min
- Fix issues: 15 min

**Total: ~2 hours**

## 🚀 Launch Checklist
- [ ] `lib/profile-updater.ts` created & tested
- [ ] `app/api/chat/route.ts` updated with profile injection
- [ ] 3+ test conversations show profile updates
- [ ] Supabase query confirms updates persist
- [ ] `npm run build` passes
- [ ] Push to `blackboxai/enhancement-suggestions`
- [ ] Manual QA on live dashboard

---

**Next After 2A**: Phase 3 (Monetization) - Supabase Auth + Teacher Dashboard
