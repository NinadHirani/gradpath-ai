# TODAY'S ACTION ITEMS ⚡

> **Priority**: Do these in order, today if possible
> **Time Budget**: 2-4 hours
> **Expected Outcome**: One meaningful feature working end-to-end

---

## 🎯 Your Single Goal Today

**Get user memory injected into the chat route**, so the AI remembers what the student studied yesterday.

This is the **highest-ROI task** — everything else flows from this.

---

## Task 1: Read the Current Chat Route (30 min)

**Objective**: Understand what exists, what's missing

```bash
# File to read:
app/api/chat/route.ts
```

**Questions to answer**:
- [ ] Does it load the user's profile?
- [ ] Does it have access to weak areas?
- [ ] Does it update the profile after response?
- [ ] What LLM is it calling? (Groq? OpenAI?)

**Action**: Read the file. If it already does these things, skip to Task 3.

---

## Task 2: Create profile-updater.ts (45 min)

**File to Create**: `lib/profile-updater.ts`

**Code**:
```typescript
import { loadUserProfileJson, saveUserProfileJson } from "./user-profile-json";
import type { SupabaseStudentProfile } from "./types";

export async function injectUserProfileIntoPrompt(
  userId: string
): Promise<string> {
  const profile = await loadUserProfileJson(userId);

  if (!profile) {
    return ""; // New user, no context to inject
  }

  return `
## Your Learning Context

### Weak Areas (Need More Practice)
${profile.weakAreas?.length > 0 ? profile.weakAreas.map(w => `- ${w}`).join("\n") : "- None identified yet"}

### Strong Areas (You're Good Here)
${profile.strongAreas?.length > 0 ? profile.strongAreas.map(s => `- ${s}`).join("\n") : "- None identified yet"}

### Recent Topics
You've been studying: ${profile.recentTopics?.slice(0, 5).join(", ") || "Just getting started"}

**Your role**: Focus explanations on weak areas. Maintain momentum in strong areas.
`;
}

export async function updateProfileFromMessages(
  userId: string,
  messages: any[],
  aiResponse: string
): Promise<void> {
  const profile = await loadUserProfileJson(userId);

  // Extract topics mentioned
  const topicKeywords = aiResponse.match(/(?:topic|concept|chapter|unit)\s+[\w\s]+/gi) || [];
  const extractedTopics = topicKeywords.map(t => t.replace(/^topic|concept|chapter|unit\s+/i, "").trim());

  // Detect weak areas (if AI says "common confusion" or "tricky part")
  const weakAreaCues = ["confus", "tricky", "often struggle", "mistake", "careful"];
  const hasWeakAreaCue = weakAreaCues.some(cue => aiResponse.toLowerCase().includes(cue));

  if (extractedTopics.length > 0) {
    const updatedTopics = [...new Set([...(profile.recentTopics || []), ...extractedTopics])];
    profile.recentTopics = updatedTopics.slice(-10); // Keep last 10
  }

  if (hasWeakAreaCue) {
    // Simple heuristic: if AI warns about something, student might be weak in it
    const warnings = topicKeywords.slice(0, 1); // Take first mentioned topic
    if (warnings.length > 0) {
      const updatedWeakAreas = [...new Set([...(profile.weakAreas || []), ...warnings])];
      profile.weakAreas = updatedWeakAreas.slice(0, 5); // Keep top 5
    }
  }

  // Save updated profile
  await saveUserProfileJson(userId, profile);
}
```

**Checklist**:
- [ ] File created at `lib/profile-updater.ts`
- [ ] Import statements work
- [ ] Exports are typed

---

## Task 3: Update Chat Route (45 min)

**File to Update**: `app/api/chat/route.ts`

**Find this section** (approximate):
```typescript
export async function POST(req: Request) {
  const { messages } = await req.json();
  // ... existing code ...
}
```

**Replace/enhance with**:
```typescript
import { injectUserProfileIntoPrompt, updateProfileFromMessages } from "@/lib/profile-updater";
import { loadUserProfileJson } from "@/lib/user-profile-json";

export async function POST(req: Request) {
  const { messages, userId = DEFAULT_USER_ID } = await req.json();

  // ✨ NEW: Inject user memory
  const userContextPrompt = await injectUserProfileIntoPrompt(userId);

  // Prepare system prompt with context
  const systemPrompt = `${EXISTING_SYSTEM_PROMPT}

${userContextPrompt}`;

  // Call your LLM (Groq/OpenAI/etc) with enhanced system prompt
  const response = await callLLM({
    messages,
    system: systemPrompt,
    // ... other params ...
  });

  // ✨ NEW: Update profile based on what we told them
  await updateProfileFromMessages(userId, messages, response.content);

  return Response.json(response);
}
```

**Checklist**:
- [ ] Imported `injectUserProfileIntoPrompt` and `updateProfileFromMessages`
- [ ] System prompt now includes user context
- [ ] Profile updated after LLM call
- [ ] No build errors: `npm run build`

---

## Task 4: Test End-to-End (60 min)

### 4A: Local Testing

```bash
# Start dev server
npm run dev

# Visit http://localhost:3000
```

**Test sequence**:
1. [ ] Open app
2. [ ] Chat 1: "Hi, I'm struggling with binary trees"
3. [ ] Chat 2: "Tell me about sorting algorithms"
4. [ ] Chat 3: "Give me tips on weak areas"
   - **Expected**: AI should mention trees + sorting naturally

### 4B: Verify Profile Update

**In terminal** (inside your Supabase CLI session):
```sql
SELECT * FROM user_profiles WHERE user_id = 'temp-dev-user' LIMIT 1;
```

**Expected output**:
```json
{
  "weak_areas": ["binary trees"],
  "recent_topics": ["binary trees", "sorting algorithms"],
  "strong_areas": []
}
```

**Checklist**:
- [ ] Chat flows work end-to-end
- [ ] AI mentions weak areas naturally
- [ ] Profile table updates after conversations
- [ ] No console errors

---

## Task 5: Commit to Git (15 min)

```bash
# From repo root
git add -A

# Check what you're committing
git diff --cached

# Commit with message
git commit -m "feat: inject user memory into chat route

- Added lib/profile-updater.ts for memory management
- Chat route now loads and injects user profile into system prompt
- Profile automatically updates after each conversation
- Students now get personalized responses based on learning history

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"

# If using branch
git push origin blackboxai/enhancement-suggestions
```

---

## Success Criteria ✓

After completing all 5 tasks, you should have:

- ✅ **Memory Injection**: Chat route reads user weak areas
- ✅ **Profile Update**: Weak areas auto-update after each chat
- ✅ **End-to-End Test**: Tested locally, works
- ✅ **Committed**: Changes saved to git

---

## If You Get Stuck

### Error: "loadUserProfileJson is not found"
**Fix**: Check that `user-profile-json.ts` file exists in `lib/` and exports the function.

### Error: "profile is undefined"
**Fix**: New users have no profile yet. Add a null check:
```typescript
const profile = await loadUserProfileJson(userId) || { weakAreas: [], strongAreas: [], recentTopics: [] };
```

### Chat route not updating after responses
**Fix**: Check that `updateProfileFromMessages()` is being called AFTER the LLM response, not before.

### Console shows old memory injected
**Fix**: Clear browser cache (`Cmd+Shift+Delete` on Mac) or incognito window.

---

## What Happens After Today

If you complete this today:

**Tomorrow**: You'll see the AI start referencing what the student learned → **students feel remembered**.

**This Week**: Add SRS daily review widget (Phase 2B) → **students get study reminders**.

**Next Week**: Add PYQ visualization (Phase 2C) → **students see exam patterns**.

**Result**: Phase 2 complete in 2-3 weeks. MVP ready for initial users.

---

## Time Breakdown

| Task | Time | Status |
|------|------|--------|
| 1. Read chat route | 30 min | ▢ Todo |
| 2. Create profile-updater | 45 min | ▢ Todo |
| 3. Update chat route | 45 min | ▢ Todo |
| 4. Test end-to-end | 60 min | ▢ Todo |
| 5. Commit to git | 15 min | ▢ Todo |
| **Total** | **195 min (3.25h)** | ▢ Todo |

---

## Questions to Keep Yourself Honest

- [ ] Did I actually test the feature, or just assume it works?
- [ ] Is the memory persisting across page reloads?
- [ ] Am I updating the profile AFTER responses, not before?
- [ ] Did I run `npm run build` to check for TypeScript errors?
- [ ] Is my git commit message clear (not "fix stuff")?

---

## One More Thing

**When you get stuck** (and you will), remember:
- Your codebase is well-structured — errors are usually small
- The infrastructure is 80% complete — you're just connecting pieces
- This is the highest-impact task you can do today

**You got this.** 💪

---

## Links to Other Docs

- `PHASE-0-COMPLETE.md` — What's already done (security, cleanup)
- `PHASE-2-ROADMAP.md` — Full Phase 2 plan (what comes after today)
- `ARCHITECTURE-ANALYSIS.md` — Deep dive into codebase structure
- `PHASE-3-MONETIZATION.md` — Go-to-market strategy
