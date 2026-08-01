-- Migration 006: Multi-Roadmap Support for Academic Copilot
-- Supports multiple saved roadmaps per user (one active per subject)

CREATE TABLE IF NOT EXISTS active_roadmaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  roadmap_data JSONB NOT NULL,
  current_unit INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (user_id, subject)
);

-- Index for fetching a user's roadmaps ordered by most recently updated
CREATE INDEX IF NOT EXISTS idx_active_roadmaps_user_updated ON active_roadmaps (user_id, updated_at DESC);

-- RLS
ALTER TABLE active_roadmaps ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'active_roadmaps' AND policyname = 'Users can manage their own active roadmaps'
  ) THEN
    DROP POLICY IF EXISTS "Users can manage their own active roadmaps" ON active_roadmaps;
CREATE POLICY "Users can manage their own active roadmaps" ON active_roadmaps
      FOR ALL USING (auth.uid()::text = user_id);
  END IF;
END $$;
