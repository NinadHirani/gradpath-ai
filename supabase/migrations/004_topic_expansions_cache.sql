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

DROP POLICY IF EXISTS "Users can read their own topic expansions" ON topic_expansions;
create policy "Users can read their own topic expansions"
  on topic_expansions for select
  using (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own topic expansions" ON topic_expansions;
create policy "Users can insert their own topic expansions"
  on topic_expansions for insert
  with check (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own topic expansions" ON topic_expansions;
create policy "Users can update their own topic expansions"
  on topic_expansions for update
  using (auth.uid() = user_id);
