-- =============================================
-- Five Brains Database Schema for Supabase
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- =============================================
-- USERS & PROFILES
-- =============================================

-- User profiles table
-- User profiles table (Unified)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT UNIQUE NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'student',
  subscription_tier TEXT DEFAULT 'free',
  onboarding_complete BOOLEAN DEFAULT FALSE,
  show_to_recruiters BOOLEAN DEFAULT FALSE,
  weak_topics TEXT[] DEFAULT '{}',
  strong_topics TEXT[] DEFAULT '{}',
  repeated_questions TEXT[] DEFAULT '{}',
  learning_patterns JSONB DEFAULT '{}',
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_interactions_user_id ON user_interactions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_interactions_created_at ON user_interactions(created_at DESC);

-- Unified per-user intelligence snapshots from dashboard/career/copilot/onboarding.
CREATE TABLE IF NOT EXISTS user_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE,
  learning_velocity TEXT,
  retention_score INTEGER,
  most_studied_subject TEXT,
  weakest_subject TEXT,
  target_role TEXT,
  aligned_subjects TEXT[] DEFAULT '{}',
  gap_skills TEXT[] DEFAULT '{}',
  active_roadmap_subject TEXT,
  active_roadmap_unit INTEGER,
  active_roadmap_total_units INTEGER,
  next_exam_date TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_user_insights_user_id ON user_insights(user_id);

-- =============================================
-- PYQ (Previous Year Questions)
-- =============================================

-- PYQs storage table
CREATE TABLE IF NOT EXISTS pyqs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject TEXT NOT NULL,
  unit TEXT NOT NULL,
  topic TEXT,
  question_text TEXT NOT NULL,
  question_type TEXT DEFAULT 'short_answer',
  marks INTEGER DEFAULT 5,
  year INTEGER,
  semester INTEGER,
  university TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for PYQ queries
CREATE INDEX IF NOT EXISTS idx_pyqs_subject ON pyqs(subject);
CREATE INDEX IF NOT EXISTS idx_pyqs_unit ON pyqs(unit);
CREATE INDEX IF NOT EXISTS idx_pyqs_university ON pyqs(university);
CREATE INDEX IF NOT EXISTS idx_pyqs_semester ON pyqs(semester);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_pyqs_subject_unit ON pyqs(subject, unit);

-- PYQ uploaded papers metadata
CREATE TABLE IF NOT EXISTS pyq_papers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject TEXT NOT NULL,
  semester INTEGER,
  university TEXT,
  file_name TEXT NOT NULL,
  source_document_id UUID,
  extracted_questions_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Canonical grouped questions after exact/semantic repeat merging
CREATE TABLE IF NOT EXISTS pyq_question_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject TEXT NOT NULL,
  canonical_question TEXT NOT NULL,
  normalized_question TEXT NOT NULL,
  unit TEXT,
  topic TEXT,
  marks INTEGER DEFAULT 5,
  asked_count INTEGER DEFAULT 1,
  first_asked_year INTEGER,
  last_asked_year INTEGER,
  asked_years INTEGER[] DEFAULT '{}',
  match_type TEXT DEFAULT 'exact',
  frequency_label TEXT DEFAULT 'Single',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Individual occurrences that belong to one canonical group
CREATE TABLE IF NOT EXISTS pyq_question_occurrences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES pyq_question_groups(id) ON DELETE CASCADE,
  pyq_id UUID REFERENCES pyqs(id) ON DELETE SET NULL,
  year INTEGER,
  marks INTEGER,
  unit TEXT,
  topic TEXT,
  question_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Generated final answers for canonical grouped questions
CREATE TABLE IF NOT EXISTS pyq_generated_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES pyq_question_groups(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  marks INTEGER,
  target_pages NUMERIC(4,2),
  asked_count INTEGER,
  asked_years INTEGER[] DEFAULT '{}',
  figure_hint TEXT,
  table_hint TEXT,
  source_grounded BOOLEAN DEFAULT true,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pyq_papers_subject ON pyq_papers(subject);
CREATE INDEX IF NOT EXISTS idx_pyq_groups_subject ON pyq_question_groups(subject);
CREATE INDEX IF NOT EXISTS idx_pyq_groups_match_type ON pyq_question_groups(match_type);
CREATE INDEX IF NOT EXISTS idx_pyq_groups_asked_count ON pyq_question_groups(asked_count DESC);
CREATE INDEX IF NOT EXISTS idx_pyq_occurrences_group_id ON pyq_question_occurrences(group_id);
CREATE INDEX IF NOT EXISTS idx_pyq_answers_group_id ON pyq_generated_answers(group_id);

-- =============================================
-- DOCUMENTS & VECTORS
-- =============================================

-- Documents metadata (updated with storage support)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT DEFAULT 'anonymous',
  file_name TEXT NOT NULL,
  storage_path TEXT,
  file_size INTEGER,
  mime_type TEXT,
  content TEXT,
  chunk_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'processing',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Document chunks with embeddings (using vector extension)
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding VECTOR(1536),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- Indexes for document queries
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks(document_id);

-- Vector similarity search index (cosine distance)
-- Note: You'll need pgvector extension installed
-- CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding ON document_chunks 
-- USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- =============================================
-- ACADEMIC CONTEXT PRESETS
-- =============================================

-- University and subject presets
CREATE TABLE IF NOT EXISTS context_presets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  university_code TEXT UNIQUE NOT NULL,
  university_name TEXT NOT NULL,
  subjects JSONB DEFAULT '{}',
  semesters INTEGER[] DEFAULT '{1,2,3,4,5,6,7,8}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- SEED DATA
-- =============================================

-- Seed sample PYQs
INSERT INTO pyqs (subject, unit, unit, topic, question_text, question_type, marks, year, semester, university) VALUES
-- DSA
('DSA', 'Unit 1', 'Arrays', 'Explain the difference between arrays and linked lists.', 'short_answer', 5, 2023, 3, 'GTU'),
('DSA', 'Unit 1', 'Arrays', 'Write a program to find maximum subarray sum using Kadane''s algorithm.', 'long_answer', 10, 2023, 3, 'GTU'),
('DSA', 'Unit 1', 'Arrays', 'Explain time complexity of array operations.', 'short_answer', 5, 2022, 3, 'GTU'),
('DSA', 'Unit 2', 'Linked Lists', 'Implement a doubly linked list with insertion and deletion.', 'long_answer', 10, 2022, 3, 'GTU'),
('DSA', 'Unit 2', 'Linked Lists', 'What are advantages of linked lists over arrays?', 'short_answer', 5, 2022, 3, 'GTU'),
('DSA', 'Unit 3', 'Stacks', 'Explain stack with example and state its applications.', 'short_answer', 5, 2023, 3, 'GTU'),
('DSA', 'Unit 3', 'Queues', 'Explain circular queue and its advantages.', 'short_answer', 5, 2023, 3, 'GTU'),
('DSA', 'Unit 4', 'Trees', 'Explain binary tree traversal methods.', 'short_answer', 5, 2022, 3, 'GTU'),
('DSA', 'Unit 4', 'Trees', 'Implement BST search operation.', 'long_answer', 10, 2023, 3, 'GTU'),
('DSA', 'Unit 5', 'Graphs', 'Explain BFS and DFS with examples.', 'short_answer', 5, 2022, 3, 'GTU'),
-- Operating Systems
('OS', 'Unit 1', 'Introduction', 'What is OS? Explain its functions.', 'short_answer', 5, 2023, 4, 'GTU'),
('OS', 'Unit 2', 'Process', 'Explain process control block.', 'short_answer', 5, 2022, 4, 'GTU'),
('OS', 'Unit 3', 'Scheduling', 'Explain FCFS scheduling algorithm with example.', 'short_answer', 5, 2023, 4, 'GTU'),
('OS', 'Unit 3', 'Scheduling', 'Compare FCFS, SJF, and Round Robin scheduling.', 'long_answer', 10, 2022, 4, 'GTU'),
('OS', 'Unit 4', 'Memory Management', 'Explain paging and segmentation with advantages.', 'short_answer', 5, 2023, 4, 'GTU'),
('OS', 'Unit 4', 'Memory Management', 'Explain virtual memory concept.', 'short_answer', 5, 2022, 4, 'GTU'),
('OS', 'Unit 5', 'File Systems', 'Explain file allocation methods (contiguous, linked, indexed).', 'short_answer', 5, 2022, 4, 'GTU'),
-- AJP (Advanced Java Programming)
('AJP', 'Unit 1', 'JDBC', 'Explain JDBC architecture and drivers.', 'short_answer', 5, 2023, 5, 'GTU'),
('AJP', 'Unit 1', 'JDBC', 'Write a program to perform CRUD operations using JDBC.', 'long_answer', 10, 2022, 5, 'GTU'),
('AJP', 'Unit 2', 'Servlets', 'Explain servlet lifecycle.', 'short_answer', 5, 2023, 5, 'GTU'),
('AJP', 'Unit 2', 'Servlets', 'Explain difference between GET and POST methods.', 'short_answer', 5, 2022, 5, 'GTU'),
('AJP', 'Unit 3', 'JSP', 'Explain JSP implicit objects.', 'short_answer', 5, 2023, 5, 'GTU'),
('AJP', 'Unit 3', 'JSP', 'Explain difference between Servlet and JSP.', 'short_answer', 5, 2022, 5, 'GTU'),
('AJP', 'Unit 4', 'Hibernate', 'Explain Hibernate ORM framework.', 'short_answer', 5, 2023, 5, 'GTU'),
('AJP', 'Unit 5', 'Spring', 'Explain Spring framework and its modules.', 'short_answer', 5, 2022, 5, 'GTU'),
-- Internet of Things
('IOT', 'Unit 1', 'Introduction', 'What is IoT? Explain its architecture.', 'short_answer', 5, 2023, 6, 'GTU'),
('IOT', 'Unit 1', 'Introduction', 'Explain IoT enabled devices and sensors.', 'short_answer', 5, 2022, 6, 'GTU'),
('IOT', 'Unit 2', 'Communication', 'Explain MQTT protocol in IoT.', 'short_answer', 5, 2023, 6, 'GTU'),
('IOT', 'Unit 3', 'Cloud', 'Explain IoT cloud platforms.', 'short_answer', 5, 2022, 6, 'GTU'),
('IOT', 'Unit 4', 'Security', 'Explain IoT security challenges.', 'short_answer', 5, 2023, 6, 'GTU')
ON CONFLICT DO NOTHING;

-- Seed university presets
INSERT INTO context_presets (university_code, university_name, subjects, semesters) VALUES
('GTU', 'Gujarat Technological University', 
 '{"DSA": ["Data Structures and Algorithms", "Unit 1-5"], "OS": ["Operating Systems", "Unit 1-5"], "AJP": ["Advanced Java Programming", "Unit 1-5"], "IOT": ["Internet of Things", "Unit 1-5"]}', 
 '{1,2,3,4,5,6,7,8}'),
('MU', 'Mumbai University',
 '{"DS": ["Data Structures", "Unit 1-4"], "OS": ["Operating Systems", "Unit 1-5"], "WT": ["Web Technologies", "Unit 1-4"]}',
 '{1,2,3,4,5,6,7,8}'),
('DU', 'Delhi University',
 '{"CS": ["Computer Science", "Unit 1-5"], "AI": ["Artificial Intelligence", "Unit 1-4"]}',
 '{1,2,3,4,5,6,7,8}')
ON CONFLICT (university_code) DO NOTHING;

-- =============================================
-- CHAT SESSIONS & MESSAGES (For ChatGPT-like history)
-- =============================================

-- Chat sessions table
CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  title TEXT DEFAULT 'New Chat',
  mode TEXT DEFAULT 'study',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE IF EXISTS chat_sessions
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  model_used TEXT,
  tokens_used INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

-- Indexes for chat queries
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated_at ON chat_sessions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);

-- =============================================
-- ROW LEVEL SECURITY (Optional)
-- =============================================

-- Enable RLS (uncomment if needed)
-- ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_interactions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Policy to allow users to access their own data
-- DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
CREATE POLICY "Users can view own profile" ON user_profiles
--   FOR SELECT USING (auth.uid()::text = user_id);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to auto-update timestamps
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- SPACED REPETITION SYSTEM (SRS)
-- =============================================

CREATE TABLE IF NOT EXISTS srs_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  topic_name TEXT NOT NULL,
  interval INTEGER DEFAULT 1,          -- Days until next review
  repetition INTEGER DEFAULT 0,        -- Number of times reviewed
  ease_factor FLOAT DEFAULT 2.5,       -- SM-2 ease factor
  next_review_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_srs_next_review ON srs_items(user_id, next_review_date);

-- =============================================
-- PYQ QUESTIONS (Used for Analysis)
-- =============================================

CREATE TABLE IF NOT EXISTS pyq_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  unit TEXT NOT NULL,
  topic TEXT NOT NULL,
  question TEXT,
  marks INTEGER DEFAULT 5,
  year INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed data for testing removed. Users will populate this via analysis.


-- =============================================
-- TEACHER LICENSES (Used for Monetization)
-- =============================================

CREATE TABLE IF NOT EXISTS institute_licenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  institute_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  license_type TEXT DEFAULT 'trial',
  seats INTEGER DEFAULT 30,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);

-- =============================================
-- GOAL-BASED AI STUDY PATH GENERATOR
-- =============================================

-- 1. study_plans — Core plan with exam metadata
CREATE TABLE IF NOT EXISTS study_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL, -- auth.uid()
  exam_name TEXT NOT NULL,
  exam_date DATE NOT NULL,
  target_grade TEXT,
  daily_study_hours INTEGER DEFAULT 2,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'archived')),
  readiness_score INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partial unique index to ensure only one active plan per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_plans_active_user ON study_plans (user_id) WHERE (status = 'active');
CREATE INDEX IF NOT EXISTS idx_study_plans_user_id ON study_plans (user_id);

-- 2. study_plan_topics — Extracted topics with priority scores
CREATE TABLE IF NOT EXISTS study_plan_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  unit TEXT,
  subtopics JSONB DEFAULT '[]',
  order_index INTEGER NOT NULL,
  difficulty_score FLOAT DEFAULT 0.5,
  priority_score FLOAT DEFAULT 0.5,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  mastery_level FLOAT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_plan_topics_plan_id ON study_plan_topics (plan_id, order_index);

-- 3. study_plan_tasks — Daily task schedule
CREATE TABLE IF NOT EXISTS study_plan_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES study_plan_topics(id) ON DELETE CASCADE,
  task_type TEXT NOT NULL CHECK (task_type IN ('learn', 'practice', 'quiz', 'review', 'mock_test')),
  scheduled_date DATE NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'skipped', 'rescheduled')),
  score INTEGER, -- for quizzes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_plan_tasks_plan_date ON study_plan_tasks (plan_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_study_plan_tasks_plan_status ON study_plan_tasks (plan_id, status);

-- 4. study_plan_topic_notes — Cached AI-generated notes (lazy)
CREATE TABLE IF NOT EXISTS study_plan_topic_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES study_plan_topics(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_plan_topic_notes_topic_id ON study_plan_topic_notes (topic_id);

-- 5. study_plan_progress — Aggregated progress snapshot
CREATE TABLE IF NOT EXISTS study_plan_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  tasks_completed INTEGER DEFAULT 0,
  tasks_total INTEGER DEFAULT 0,
  readiness_score INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(plan_id, date)
);

CREATE INDEX IF NOT EXISTS idx_study_plan_progress_plan_date ON study_plan_progress (plan_id, date);

