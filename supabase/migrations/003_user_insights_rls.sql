-- ============================================================
-- Migration: Add RLS policies to user_insights table
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- Enable RLS on user_insights
ALTER TABLE user_insights ENABLE ROW LEVEL SECURITY;

-- Users can view their own insights
DROP POLICY IF EXISTS "Users can view own insights" ON user_insights;
CREATE POLICY "Users can view own insights"
  ON user_insights FOR SELECT
  USING (auth.uid()::text = user_id);

-- Users can update their own insights
DROP POLICY IF EXISTS "Users can update own insights" ON user_insights;
CREATE POLICY "Users can update own insights"
  ON user_insights FOR UPDATE
  USING (auth.uid()::text = user_id);

-- Service role (and authenticated users for self) can insert
DROP POLICY IF EXISTS "Allow insert own insights" ON user_insights;
CREATE POLICY "Allow insert own insights"
  ON user_insights FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);
