-- ============================================================================
-- Phase 2A-Extended: Student Profiles Table
-- ============================================================================
-- This table stores learned student profiles from the memory loop
-- Enables persistence across sessions and teacher batch analytics

CREATE TABLE IF NOT EXISTS student_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

  -- User identification
  user_id TEXT NOT NULL UNIQUE,

  -- Personal information
  name TEXT,
  university TEXT,
  degree TEXT,
  location TEXT,
  job TEXT,

  -- Learning profile
  weak_areas TEXT[] DEFAULT '{}',           -- Topics student struggles with
  strong_areas TEXT[] DEFAULT '{}',         -- Topics student excels at
  facts TEXT[] DEFAULT '{}',                -- General facts about student

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- Row Level Security (RLS) - Protect student data
-- ============================================================================

ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;

-- Students can only read their own profile
CREATE POLICY "students_read_own_profile" ON student_profiles
  FOR SELECT
  USING (user_id::UUID = auth.uid() OR auth.jwt() ->> 'role' = 'teacher');

-- Teachers can read profiles of their enrolled students (after Phase 3)
-- For now, just allow service role
CREATE POLICY "service_role_all_access" ON student_profiles
  FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- Indexes for performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_student_profiles_user_id ON student_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_student_profiles_weak_areas ON student_profiles USING GIN(weak_areas);
CREATE INDEX IF NOT EXISTS idx_student_profiles_strong_areas ON student_profiles USING GIN(strong_areas);
CREATE INDEX IF NOT EXISTS idx_student_profiles_updated_at ON student_profiles(updated_at DESC);

-- ============================================================================
-- Trigger to update updated_at timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION update_student_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER student_profiles_updated_at_trigger
BEFORE UPDATE ON student_profiles
FOR EACH ROW
EXECUTE FUNCTION update_student_profiles_updated_at();

-- ============================================================================
-- Test data (optional - remove in production)
-- ============================================================================

-- INSERT INTO student_profiles (user_id, name, university, weak_areas, strong_areas)
-- VALUES
--   ('test_user_1', 'Alice', 'IIT Bombay', ARRAY['thermodynamics', 'quantum mechanics'], ARRAY['calculus', 'physics']),
--   ('test_user_2', 'Bob', 'GTU', ARRAY['organic chemistry'], ARRAY['mathematics', 'data structures']);

-- ============================================================================
-- Phase 3 Tables (will be added later)
-- Note: The following tables are placeholders for Phase 3 monetization
-- ============================================================================

-- profiles table - User authentication & subscription (Phase 3)
-- CREATE TABLE profiles (
--   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
--   user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id),
--   email TEXT UNIQUE NOT NULL,
--   role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
--   subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro')),
--   created_at TIMESTAMPTZ DEFAULT now()
-- );

-- classes table - Teacher's classes (Phase 3)
-- CREATE TABLE classes (
--   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
--   teacher_id UUID NOT NULL REFERENCES profiles(id),
--   name TEXT NOT NULL,
--   subject TEXT,
--   max_students INT DEFAULT 30,
--   created_at TIMESTAMPTZ DEFAULT now()
-- );

-- class_enrollments table - Student enrollment (Phase 3)
-- CREATE TABLE class_enrollments (
--   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
--   class_id UUID NOT NULL REFERENCES classes(id),
--   student_id UUID NOT NULL REFERENCES profiles(id),
--   joined_at TIMESTAMPTZ DEFAULT now()
-- );
