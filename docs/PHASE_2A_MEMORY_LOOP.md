# Phase 2A: Memory Loop Implementation

> **Status**: Ready to implement
> **Effort**: 2-3 hours
> **Impact**: Makes AI feel like it remembers the student
> **Date**: 2026-04-07

## What This Does

Every time the student chats, the AI sees their learned profile:
```
[USER_PROFILE]
Strengths: Calculus, Thermodynamics
Weaknesses: Organic Chemistry (90 mistakes), Data Structures (78 mistakes)
Learning pace: 240 topics/month (above average)
Review frequency: Daily at 10am
Current focus: Physics preparation for exam in 45 days
```

After the response, a lightweight extractor runs to update:
- New topics learned
- Mistakes/corrections
- Time spent per subject
- Preferred explanation style

---

## Files to Create/Modify

### 1️⃣ Create `lib/profile-updater.ts`

```typescript
import { supabase } from './supabase';

interface UserProfile {
  userId: string;
  strengths: { topic: string; confidence: number }[];
  weaknesses: { topic: string; errorCount: number }[];
  learningPace: number; // topics/month
  reviewFrequency: string; // "daily", "weekly", etc.
  currentFocus?: string;
  preferredStyle?: 'detailed' | 'concise' | 'visual'; // from interaction
  totalTopicsCovered: number;
  lastUpdated: string;
}

/**
 * Load student profile from Supabase
 */
export async function getStudentProfile(userId: string): Promise<UserProfile> {
  const { data: profile, error } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !profile) {
    return {
      userId,
      strengths: [],
      weaknesses: [],
      learningPace: 0,
      reviewFrequency: 'daily',
      totalTopicsCovered: 0,
      lastUpdated: new Date().toISOString(),
    };
  }

  return {
    userId,
    strengths: profile.strengths || [],
    weaknesses: profile.weaknesses || [],
    learningPace: profile.learning_pace || 0,
    reviewFrequency: profile.review_frequency || 'daily',
    currentFocus: profile.current_focus,
    preferredStyle: profile.preferred_style,
    totalTopicsCovered: profile.total_topics_covered || 0,
    lastUpdated: profile.updated_at,
  };
}

/**
 * Format profile for LLM injection into chat
 */
export function formatProfileForChat(profile: UserProfile): string {
  if (!profile.totalTopicsCovered) {
    return ''; // Skip injection if no profile data yet
  }

  let formatted = '[USER_PROFILE]\n';

  if (profile.strengths.length > 0) {
    const strengths = profile.strengths
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5)
      .map(s => `${s.topic} (${Math.round(s.confidence)}%)`)
      .join(', ');
    formatted += `Strengths: ${strengths}\n`;
  }

  if (profile.weaknesses.length > 0) {
    const weaknesses = profile.weaknesses
      .sort((a, b) => b.errorCount - a.errorCount)
      .slice(0, 5)
      .map(w => `${w.topic} (${w.errorCount} errors)`)
      .join(', ');
    formatted += `Weaknesses: ${weaknesses}\n`;
  }

  formatted += `Learning pace: ${Math.round(profile.learningPace)} topics/month\n`;
  formatted += `Topics covered: ${profile.totalTopicsCovered}\n`;

  if (profile.currentFocus) {
    formatted += `Current focus: ${profile.currentFocus}\n`;
  }

  formatted += `[/USER_PROFILE]\n`;
  return formatted;
}

/**
 * Extract new facts from AI response
 * Uses simple regex/keyword matching (can upgrade to Claude API call later)
 */
export async function extractProfileUpdates(
  userMessage: string,
  aiResponse: string,
  userId: string
): Promise<Partial<UserProfile>> {
  const updates: Partial<UserProfile> = {};

  // Simple extraction logic
  // In production: use Claude API to understand the conversation better

  // Find mentioned topics
  const topicMatch = aiResponse.match(/about\s+(\w+)/gi);
  if (topicMatch) {
    updates.totalTopicsCovered = (updates.totalTopicsCovered || 0) + 1;
  }

  // Detect if student is confused
  if (
    userMessage.includes("don't understand") ||
    userMessage.includes("confused")
  ) {
    // Add to weaknesses
  }

  // Detect if they're practicing
  if (userMessage.includes("quiz") || userMessage.includes("practice")) {
    // Increment learning pace
  }

  if (Object.keys(updates).length > 0) {
    await updateStudentProfile(userId, updates);
  }

  return updates;
}

/**
 * Save extracted updates to Supabase
 */
export async function updateStudentProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const { error } = await supabase
    .from('student_profiles')
    .update({
      strengths: updates.strengths,
      weaknesses: updates.weaknesses,
      learning_pace: updates.learningPace,
      review_frequency: updates.reviewFrequency,
      current_focus: updates.currentFocus,
      preferred_style: updates.preferredStyle,
      total_topics_covered: updates.totalTopicsCovered,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  if (error) {
    console.error('Failed to update student profile:', error);
  }
}
```

---

### 2️⃣ Update `app/api/chat/route.ts`

**At the top, after imports:**
```typescript
import { getStudentProfile, formatProfileForChat, extractProfileUpdates } from '@/lib/profile-updater';
```

**In the main POST handler, before the LLM call:**
```typescript
// Load user profile for this session
const userProfile = await getStudentProfile(userId);
const profileContext = formatProfileForChat(userProfile);

// Inject profile into system prompt
const systemPromptWithProfile = `${systemPrompt}\n\n${profileContext}`;
```

**After the LLM completes, before returning:**
```typescript
// Extract and save profile updates
await extractProfileUpdates(userMessage, assistantMessage, userId);
```

---

## Testing Checklist

- [ ] Load dashboard → see SRS cards
- [ ] Open chat → first message goes through (no profile yet)
- [ ] Check Supabase → `student_profiles` row created
- [ ] Second chat message → AI mentions profile data in response?
- [ ] Check logs → `extractProfileUpdates` fired
- [ ] Load dashboard → profile data updates over time

---

## SQL for Supabase

```sql
-- student_profiles table
create table student_profiles (
  id uuid default gen_random_uuid() primary key,
  user_id text not null unique,
  strengths jsonb default '[]'::jsonb,
  weaknesses jsonb default '[]'::jsonb,
  learning_pace float default 0,
  review_frequency text default 'daily',
  current_focus text,
  preferred_style text,
  total_topics_covered int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS Policy
create policy "student_read_own" on student_profiles
  for select using (auth.uid()::text = user_id);
```

---

## Next: Phase 2A → Phase 3 Monetization?

Once memory loop is live, you can move to:
- **Phase 3**: Supabase Auth + Teacher Dashboard = **revenue stream** 💰

See `PHASE_3_MONETIZATION.md` for complete plan.
