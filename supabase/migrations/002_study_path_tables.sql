-- Tables for Goal-Based AI Study Path Generator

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

-- 6. user_credits — Update existing table for study path
ALTER TABLE user_credits ADD COLUMN IF NOT EXISTS study_plans_generated_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE user_credits ADD COLUMN IF NOT EXISTS topic_notes_generated_used INTEGER NOT NULL DEFAULT 0;

-- Enable RLS for all tables
ALTER TABLE study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_topic_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can manage their own study plans" ON study_plans;
CREATE POLICY "Users can manage their own study plans" ON study_plans
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can view topics of their plans" ON study_plan_topics;
CREATE POLICY "Users can view topics of their plans" ON study_plan_topics
  FOR SELECT USING (EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_topics.plan_id AND study_plans.user_id = auth.uid()::text));

DROP POLICY IF EXISTS "Users can manage tasks of their plans" ON study_plan_tasks;
CREATE POLICY "Users can manage tasks of their plans" ON study_plan_tasks
  FOR ALL USING (EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_tasks.plan_id AND study_plans.user_id = auth.uid()::text));

DROP POLICY IF EXISTS "Users can view notes of their topics" ON study_plan_topic_notes;
CREATE POLICY "Users can view notes of their topics" ON study_plan_topic_notes
  FOR SELECT USING (EXISTS (SELECT 1 FROM study_plan_topics JOIN study_plans ON study_plan_topics.plan_id = study_plans.id WHERE study_plan_topics.id = study_plan_topic_notes.topic_id AND study_plans.user_id = auth.uid()::text));

DROP POLICY IF EXISTS "Users can view their plan progress" ON study_plan_progress;
CREATE POLICY "Users can view their plan progress" ON study_plan_progress
  FOR SELECT USING (EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_progress.plan_id AND study_plans.user_id = auth.uid()::text));
