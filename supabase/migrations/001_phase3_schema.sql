-- ============================================================
-- Phase 3: Monetization Gate — Database Schema (Aligned to user_profiles)
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. USER_PROFILES TABLE
-- Stores user role and subscription tier
-- ============================================================
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'recruiter', 'admin')),
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium', 'pro')),
  onboarding_complete BOOLEAN DEFAULT false,
  show_to_recruiters BOOLEAN DEFAULT false,
  weak_topics TEXT[] DEFAULT '{}',
  strong_topics TEXT[] DEFAULT '{}',
  repeated_questions TEXT[] DEFAULT '{}',
  learning_patterns JSONB DEFAULT '{}',
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);

-- RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid()::text = user_id);

-- Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid()::text = user_id);

-- Service role can insert (signup API route uses supabaseAdmin)
DROP POLICY IF EXISTS "Service role can insert profiles" ON user_profiles;
CREATE POLICY "Service role can insert profiles"
  ON user_profiles FOR INSERT
  WITH CHECK (true);

-- Teachers can view student profiles in their institute
DROP POLICY IF EXISTS "Teachers can view student profiles" ON user_profiles;
CREATE POLICY "Teachers can view student profiles"
  ON user_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles AS teacher
      WHERE teacher.user_id = auth.uid()::text
      AND teacher.role IN ('teacher', 'admin')
    )
    AND role = 'student'
  );

-- Recruiters can view opted-in student profiles
DROP POLICY IF EXISTS "Recruiters can view opted-in students" ON user_profiles;
CREATE POLICY "Recruiters can view opted-in students"
  ON user_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles AS recruiter
      WHERE recruiter.user_id = auth.uid()::text
      AND recruiter.role IN ('recruiter', 'admin')
    )
    AND show_to_recruiters = true
    AND role = 'student'
  );


-- 2. USER CREDITS TABLE
-- Tracks daily usage limits for free tier
-- ============================================================
CREATE TABLE IF NOT EXISTS user_credits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  chat_messages_used INTEGER NOT NULL DEFAULT 0,
  documents_uploaded INTEGER NOT NULL DEFAULT 0,
  roadmaps_generated INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ DEFAULT (CURRENT_DATE + INTERVAL '1 day'),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_user_credits_user_date ON user_credits(user_id, date);

-- RLS
ALTER TABLE user_credits ENABLE ROW LEVEL SECURITY;

-- Users can view their own credits
DROP POLICY IF EXISTS "Users can view own credits" ON user_credits;
CREATE POLICY "Users can view own credits"
  ON user_credits FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own credits
DROP POLICY IF EXISTS "Users can update own credits" ON user_credits;
CREATE POLICY "Users can update own credits"
  ON user_credits FOR UPDATE
  USING (auth.uid() = user_id);

-- Service role can insert
DROP POLICY IF EXISTS "Service role can insert credits" ON user_credits;
CREATE POLICY "Service role can insert credits"
  ON user_credits FOR INSERT
  WITH CHECK (true);


-- 3. SUBSCRIPTIONS TABLE
-- Tracks paid subscriptions with renewal
-- ============================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('premium', 'pro')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  razorpay_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_razorpay_id ON subscriptions(razorpay_subscription_id);

-- RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can view their own subscriptions
DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can insert/update (payment routes use supabaseAdmin)
DROP POLICY IF EXISTS "Service role can insert subscriptions" ON subscriptions;
CREATE POLICY "Service role can insert subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can update subscriptions" ON subscriptions;
CREATE POLICY "Service role can update subscriptions"
  ON subscriptions FOR UPDATE
  USING (true);


-- 4. RECRUITER JOBS TABLE
-- Job postings from recruiters
-- ============================================================
CREATE TABLE IF NOT EXISTS recruiter_jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  recruiter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  required_skills TEXT[] DEFAULT '{}',
  description TEXT,
  location VARCHAR(255),
  salary_range VARCHAR(100),
  posted_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recruiter_jobs_recruiter ON recruiter_jobs(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_recruiter_jobs_active ON recruiter_jobs(is_active);

-- RLS
ALTER TABLE recruiter_jobs ENABLE ROW LEVEL SECURITY;

-- Recruiters can manage their own jobs
DROP POLICY IF EXISTS "Recruiters can manage own jobs" ON recruiter_jobs;
CREATE POLICY "Recruiters can manage own jobs"
  ON recruiter_jobs FOR ALL
  USING (auth.uid() = recruiter_id);

-- Students can view active jobs
DROP POLICY IF EXISTS "Students can view active jobs" ON recruiter_jobs;
CREATE POLICY "Students can view active jobs"
  ON recruiter_jobs FOR SELECT
  USING (is_active = true);


-- 5. RECRUITER APPLICATIONS TABLE
-- Student applications to jobs
-- ============================================================
CREATE TABLE IF NOT EXISTS recruiter_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID REFERENCES recruiter_jobs(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  applied_at TIMESTAMPTZ DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'shortlisted', 'rejected')),
  cover_note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(job_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_job ON recruiter_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_student ON recruiter_applications(student_id);

-- RLS
ALTER TABLE recruiter_applications ENABLE ROW LEVEL SECURITY;

-- Students can view and create their own applications
DROP POLICY IF EXISTS "Students can manage own applications" ON recruiter_applications;
CREATE POLICY "Students can manage own applications"
  ON recruiter_applications FOR ALL
  USING (auth.uid() = student_id);

-- Recruiters can view applications for their jobs
DROP POLICY IF EXISTS "Recruiters can view applications for their jobs" ON recruiter_applications;
CREATE POLICY "Recruiters can view applications for their jobs"
  ON recruiter_applications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM recruiter_jobs
      WHERE recruiter_jobs.id = recruiter_applications.job_id
      AND recruiter_jobs.recruiter_id = auth.uid()
    )
  );

-- Recruiters can update application status
DROP POLICY IF EXISTS "Recruiters can update application status" ON recruiter_applications;
CREATE POLICY "Recruiters can update application status"
  ON recruiter_applications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM recruiter_jobs
      WHERE recruiter_jobs.id = recruiter_applications.job_id
      AND recruiter_jobs.recruiter_id = auth.uid()
    )
  );


-- ============================================================
-- AUTO-UPDATE updated_at TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recruiter_jobs_updated_at
  BEFORE UPDATE ON recruiter_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recruiter_applications_updated_at
  BEFORE UPDATE ON recruiter_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
