# AI Academic Copilot — Data Model Changes

## Goal

Two backend gaps surfaced while redesigning the UI (see
`COPILOT_ROADMAP_UI_SPEC.md` and `COPILOT_READING_VIEW_SPEC.md`):

1. **`prerequisites` is stored but never read.** Fixed entirely client-side already
   (`lib/copilot-progress.ts` helper in the roadmap spec) — no backend change needed,
   noted here only so it isn't re-flagged as a gap later.

2. **`expandedTopics` (the `TopicExpansion` objects — concept overview, math, examples,
   resources) only live in React state in `app/copilot/page.tsx`.** They're never
   persisted. Refreshing the page, or returning the next day, loses every expansion the
   student already generated — and `/api/copilot/expand` re-runs 3 web searches + 1 LLM
   call every single time a topic is reopened, even if nothing changed. This file fixes
   #2.

Do not touch `lib/copilot-engine.ts` generation logic (`expandTopic` itself stays as
the generator) — only add a cache layer around it.

## Note on existing schema

`migrations/`, `supabase/migrations/`, and `supabase-schema.sql` do not currently
contain a definition for the `active_roadmaps` table that `saveActiveRoadmap` /
`getFullActiveRoadmap` in `lib/copilot-engine.ts` already read/write — it appears to
have been created directly in the Supabase dashboard. Sir should confirm the live
table's exact columns before running the migration below; the migration assumes
`active_roadmaps(user_id, subject, roadmap_data, current_unit, updated_at)` matching
what the existing code writes.

## New migration

```sql
-- migrations/005_topic_expansions_cache.sql

create table if not exists topic_expansions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  subject text not null,
  expansion_data jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create index if not exists idx_topic_expansions_user_topic
  on topic_expansions (user_id, topic_id);

alter table topic_expansions enable row level security;

create policy "Users can read their own topic expansions"
  on topic_expansions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own topic expansions"
  on topic_expansions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own topic expansions"
  on topic_expansions for update
  using (auth.uid() = user_id);
```

Follow the same RLS pattern already used in `migrations/004_user_insights_rls.sql`.

## `lib/copilot-engine.ts` additions

Add alongside the existing `saveActiveRoadmap`/`getFullActiveRoadmap` functions, using
the same Supabase-with-JSON-fallback pattern already established there:

```ts
export async function getCachedExpansion(
  userId: string,
  topicId: string
): Promise<TopicExpansion | null> {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("topic_expansions")
      .select("expansion_data")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .maybeSingle();
    if (!error && data) return (data as any).expansion_data as TopicExpansion;
  } catch {
    // fall through to JSON fallback
  }
  try {
    const profile = getUserProfile(userId);
    const cache = (profile.preferences?.expansionCache || {}) as Record<string, TopicExpansion>;
    return cache[topicId] || null;
  } catch {
    return null;
  }
}

export async function saveCachedExpansion(
  userId: string,
  topicId: string,
  subject: string,
  expansion: TopicExpansion
): Promise<void> {
  if (!userId) return;
  try {
    const { error } = await supabase.from("topic_expansions").upsert({
      user_id: userId,
      topic_id: topicId,
      subject,
      expansion_data: expansion,
    });
    if (error) throw error;
  } catch {
    const profile = getUserProfile(userId);
    const cache = (profile.preferences?.expansionCache || {}) as Record<string, TopicExpansion>;
    cache[topicId] = expansion;
    updateUserProfile(userId, {
      ...profile,
      preferences: { ...(profile.preferences || {}), expansionCache: cache },
    });
  }
}
```

## `app/api/copilot/expand/route.ts` changes

Check cache before calling `expandTopic`, and save after generating:

```ts
import { resolveRequestUserId } from "@/lib/request-auth";
import { getCachedExpansion, saveCachedExpansion } from "@/lib/copilot-engine";

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  try {
    const body = await req.json();
    const { topic, subject, university } = body as {
      topic: RoadmapTopic;
      subject: string;
      university: string;
    };

    if (!topic?.id || !topic?.name || !subject) {
      return NextResponse.json(
        { error: "Missing required fields: topic (with id, name), subject" },
        { status: 400 }
      );
    }

    const cached = await getCachedExpansion(userId, topic.id);
    if (cached) {
      return NextResponse.json({ success: true, expansion: cached, meta: { cached: true } });
    }

    const expansion = await expandTopic(topic, subject, university || "Unknown");
    await saveCachedExpansion(userId, topic.id, subject, expansion);

    return NextResponse.json({ success: true, expansion, meta: { cached: false } });
  } catch (error: any) {
    console.error("[Copilot/Expand] Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Topic expansion failed" },
      { status: 500 }
    );
  }
}
```

Note `resolveRequestUserId` is already imported and used in `search`, `save`, and
`active` routes — `expand` currently does NOT call it, so `userId` isn't available there
today. Adding this auth check is required for the cache to work and is a small, low-risk
addition consistent with the other three routes.

## `app/copilot/page.tsx` — `loadActiveRoadmap` changes

When restoring an active roadmap on mount, also bulk-fetch any cached expansions for its
topics so reopening a topic in `TopicReadingView` doesn't show a loading spinner for
content that already exists. Simplest approach: add a `GET /api/copilot/expansions?subject=...`
route that returns all cached `topic_expansions` rows for the user filtered by `subject`,
and merge them into `state.expandedTopics` in the existing `useEffect` in `page.tsx`
right after the roadmap itself loads.

## Out of scope

- Cache invalidation (e.g. regenerating an expansion if the topic's subtopics changed
  after a roadmap edit). Not needed for v1 — topics are rarely edited post-generation
  today since `handleUpdateTopicNotes` etc. don't touch `subtopics`.
- Sharing cached expansions across users for the same subject/topic (would reduce LLM
  cost further but raises correctness questions if explanations should be personalized
  per university — flag as a future cost-optimization idea, not now).
