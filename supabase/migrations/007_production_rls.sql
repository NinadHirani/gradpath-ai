-- ============================================================
-- Migration 008: Production RLS Hardening
-- Run this in Supabase Dashboard → SQL Editor BEFORE deploying
-- ============================================================

-- ============================================================
-- 1. USER-OWNED TABLES (strict per-user isolation)
-- ============================================================

-- ── user_profiles ────────────────────────────────────────────
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;
CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

-- ── chat_sessions ────────────────────────────────────────────
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own chat sessions" ON chat_sessions;
CREATE POLICY "Users can manage own chat sessions"
  ON chat_sessions FOR ALL
  USING (auth.uid()::text = user_id);

-- ── chat_messages (owned via chat_sessions join) ─────────────
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own chat messages" ON chat_messages;
CREATE POLICY "Users can view own chat messages"
  ON chat_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_sessions
      WHERE chat_sessions.id = chat_messages.session_id
        AND chat_sessions.user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users can insert own chat messages" ON chat_messages;
CREATE POLICY "Users can insert own chat messages"
  ON chat_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM chat_sessions
      WHERE chat_sessions.id = chat_messages.session_id
        AND chat_sessions.user_id = auth.uid()::text
    )
  );

-- ── documents ────────────────────────────────────────────────
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own documents" ON documents;
CREATE POLICY "Users can manage own documents"
  ON documents FOR ALL
  USING (auth.uid()::text = user_id);

-- ── document_chunks (owned via documents join) ───────────────
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own document chunks" ON document_chunks;
CREATE POLICY "Users can view own document chunks"
  ON document_chunks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = document_chunks.document_id
        AND documents.user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users can insert own document chunks" ON document_chunks;
CREATE POLICY "Users can insert own document chunks"
  ON document_chunks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = document_chunks.document_id
        AND documents.user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users can delete own document chunks" ON document_chunks;
CREATE POLICY "Users can delete own document chunks"
  ON document_chunks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = document_chunks.document_id
        AND documents.user_id = auth.uid()::text
    )
  );

-- ── srs_items ────────────────────────────────────────────────
ALTER TABLE srs_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own SRS items" ON srs_items;
CREATE POLICY "Users can manage own SRS items"
  ON srs_items FOR ALL
  USING (auth.uid()::text = user_id);

-- ── pyq_questions (per-user analysis data) ───────────────────
ALTER TABLE pyq_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own PYQ questions" ON pyq_questions;
CREATE POLICY "Users can manage own PYQ questions"
  ON pyq_questions FOR ALL
  USING (auth.uid()::text = user_id);

-- ── user_credits ─────────────────────────────────────────────
-- (table created by earlier migration; add RLS if not already set)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = 'user_credits' AND c.relrowsecurity = true
  ) THEN
    ALTER TABLE user_credits ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

DROP POLICY IF EXISTS "Users can view own credits" ON user_credits;
CREATE POLICY "Users can view own credits"
  ON user_credits FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own credits" ON user_credits;
CREATE POLICY "Users can insert own credits"
  ON user_credits FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can update own credits" ON user_credits;
CREATE POLICY "Users can update own credits"
  ON user_credits FOR UPDATE
  USING (auth.uid()::text = user_id);


-- ============================================================
-- 2. SHARED REFERENCE TABLES (read-only for authenticated users)
-- ============================================================

-- ── pyqs (seed question bank) ────────────────────────────────
ALTER TABLE pyqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read PYQs" ON pyqs;
CREATE POLICY "Authenticated users can read PYQs"
  ON pyqs FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── context_presets (university metadata) ────────────────────
ALTER TABLE context_presets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read context presets" ON context_presets;
CREATE POLICY "Authenticated users can read context presets"
  ON context_presets FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── pyq_papers ───────────────────────────────────────────────
ALTER TABLE pyq_papers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read PYQ papers" ON pyq_papers;
CREATE POLICY "Authenticated users can read PYQ papers"
  ON pyq_papers FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── pyq_question_groups ──────────────────────────────────────
ALTER TABLE pyq_question_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read PYQ groups" ON pyq_question_groups;
CREATE POLICY "Authenticated users can read PYQ groups"
  ON pyq_question_groups FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── pyq_question_occurrences ─────────────────────────────────
ALTER TABLE pyq_question_occurrences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read PYQ occurrences" ON pyq_question_occurrences;
CREATE POLICY "Authenticated users can read PYQ occurrences"
  ON pyq_question_occurrences FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── pyq_generated_answers ────────────────────────────────────
ALTER TABLE pyq_generated_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read PYQ answers" ON pyq_generated_answers;
CREATE POLICY "Authenticated users can read PYQ answers"
  ON pyq_generated_answers FOR SELECT
  USING (auth.role() = 'authenticated');

-- ── institute_licenses (admin-managed) ───────────────────────
ALTER TABLE institute_licenses ENABLE ROW LEVEL SECURITY;
-- No public policy — only service_role can access this table.


-- ============================================================
-- DONE. Verify with:
--   SELECT tablename, rowsecurity
--   FROM pg_tables
--   WHERE schemaname = 'public';
-- All tables should show rowsecurity = true.
-- ============================================================
