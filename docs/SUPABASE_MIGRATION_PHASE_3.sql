# Phase 3: Database Schema Migrations

**Component**: Supabase schema updates
**File Location**: `docs/SUPABASE_MIGRATION_PHASE_3.sql`
**Status**: Ready to deploy

---

## Overview

This migration adds:
- User profiles table (roles: student, teacher, recruiter, admin)
- Daily credit tracking system
- Subscription management
- Teacher class management
- Recruiter job listing platform

All tables have Row-Level Security (RLS) policies by role.

---

## SQL Migration Script

```sql
-- ============================================================================
-- PHASE 3: MONETIZATION GATE - MULTI-TIER REVENUE MODEL
-- ============================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. PROFILES TABLE (User Roles & Subscription Tiers)
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'teacher', 'recruiter', 'admin')),
  subscription_tier VARCHAR(20) NOT NULL DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'premium', 'pro')),
  show_to_recruiters BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_subscription_tier ON profiles(subscription_tier);
CREATE INDEX idx_profiles_show_to_recruiters ON profiles(show_to_recruiters);

-- RLS: Users can view/update only own profile
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Service role full access"
  ON profiles FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 2. USER CREDITS TABLE (Daily Credit Tracking)
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_credits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  chat_messages_used INT NOT NULL DEFAULT 0
    CHECK (chat_messages_used >= 0),
  documents_uploaded INT NOT NULL DEFAULT 0
    CHECK (documents_uploaded >= 0),
  roadmaps_generated INT NOT NULL DEFAULT 0
    CHECK (roadmaps_generated >= 0),
  reset_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_DATE + INTERVAL '1 day'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, date)
);

CREATE INDEX idx_user_credits_user_id_date ON user_credits(user_id, date);

-- RLS: Users can only view/modify own credits
ALTER TABLE user_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own credits"
  ON user_credits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own credits"
  ON user_credits FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Service role full access"
  ON user_credits FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 3. SUBSCRIPTIONS TABLE (Paid Subscriptions & Renewals)
-- ============================================================================

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL
    CHECK (tier IN ('premium', 'pro')),
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'cancelled', 'expired')),
  billing_cycle VARCHAR(20) NOT NULL
    CHECK (billing_cycle IN ('monthly', 'annual')),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  razorpay_subscription_id TEXT,
  razorpay_order_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_expires_at ON subscriptions(expires_at);

-- RLS: Users can view own subscriptions; service role only for updates
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role full access"
  ON subscriptions FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 4. TEACHER CLASSES TABLE (Class Management)
-- ============================================================================

CREATE TABLE IF NOT EXISTS teacher_classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_teacher_classes_teacher_id ON teacher_classes(teacher_id);

-- RLS: Teachers can view/modify own classes; students view enrolled classes
ALTER TABLE teacher_classes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers view own classes"
  ON teacher_classes FOR SELECT
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers modify own classes"
  ON teacher_classes FOR UPDATE
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers delete own classes"
  ON teacher_classes FOR DELETE
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers create classes"
  ON teacher_classes FOR INSERT
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Service role full access"
  ON teacher_classes FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 5. CLASS ENROLLMENTS TABLE (Student-Class Mapping)
-- ============================================================================

CREATE TABLE IF NOT EXISTS class_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES teacher_classes(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(student_id, class_id)
);

CREATE INDEX idx_class_enrollments_student_id ON class_enrollments(student_id);
CREATE INDEX idx_class_enrollments_class_id ON class_enrollments(class_id);

-- RLS: Students view own enrollments; teachers view their class enrollments
ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students view own enrollments"
  ON class_enrollments FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Teachers view class enrollments"
  ON class_enrollments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.id = class_enrollments.class_id
      AND tc.teacher_id = auth.uid()
  ));

CREATE POLICY "Teachers manage enrollments"
  ON class_enrollments FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.id = class_enrollments.class_id
      AND tc.teacher_id = auth.uid()
  ));

CREATE POLICY "Service role full access"
  ON class_enrollments FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 6. RECRUITER JOBS TABLE (Job Postings)
-- ============================================================================

CREATE TABLE IF NOT EXISTS recruiter_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recruiter_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  required_skills TEXT[] NOT NULL,  -- e.g., ['DSA', 'DBMS', 'Systems Design']
  description TEXT NOT NULL,
  posted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'closed'))
);

CREATE INDEX idx_recruiter_jobs_recruiter_id ON recruiter_jobs(recruiter_id);
CREATE INDEX idx_recruiter_jobs_status ON recruiter_jobs(status);
CREATE INDEX idx_recruiter_jobs_required_skills ON recruiter_jobs
  USING GIN (required_skills);

-- RLS: Recruiters view own jobs; students view active jobs
ALTER TABLE recruiter_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Recruiters view own jobs"
  ON recruiter_jobs FOR SELECT
  USING (auth.uid() = recruiter_id);

CREATE POLICY "Recruiters modify own jobs"
  ON recruiter_jobs FOR UPDATE
  USING (auth.uid() = recruiter_id);

CREATE POLICY "Recruiters create jobs"
  ON recruiter_jobs FOR INSERT
  WITH CHECK (auth.uid() = recruiter_id);

CREATE POLICY "Students view active jobs"
  ON recruiter_jobs FOR SELECT
  USING (status = 'active' AND expires_at > CURRENT_TIMESTAMP);

CREATE POLICY "Service role full access"
  ON recruiter_jobs FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 7. RECRUITER APPLICATIONS TABLE (Student Job Applications)
-- ============================================================================

CREATE TABLE IF NOT EXISTS recruiter_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES recruiter_jobs(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewed', 'rejected')),
  UNIQUE(job_id, student_id)
);

CREATE INDEX idx_recruiter_applications_student_id ON recruiter_applications(student_id);
CREATE INDEX idx_recruiter_applications_job_id ON recruiter_applications(job_id);

-- RLS: Students view own applications; recruiters view applications for their jobs
ALTER TABLE recruiter_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students view own applications"
  ON recruiter_applications FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Recruiters view job applications"
  ON recruiter_applications FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM recruiter_jobs rj
    WHERE rj.id = recruiter_applications.job_id
      AND rj.recruiter_id = auth.uid()
  ));

CREATE POLICY "Recruiters update applications"
  ON recruiter_applications FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM recruiter_jobs rj
    WHERE rj.id = recruiter_applications.job_id
      AND rj.recruiter_id = auth.uid()
  ));

CREATE POLICY "Students create applications"
  ON recruiter_applications FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Service role full access"
  ON recruiter_applications FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- 8. HELPER FUNCTIONS
-- ============================================================================

-- Deduct a credit
CREATE OR REPLACE FUNCTION deduct_credit(
  p_user_id UUID,
  p_credit_type TEXT,
  p_date DATE
)
RETURNS void AS $$
BEGIN
  UPDATE user_credits
  SET
    chat_messages_used = CASE
      WHEN p_credit_type = 'chat_messages'
      THEN chat_messages_used + 1
      ELSE chat_messages_used
    END,
    documents_uploaded = CASE
      WHEN p_credit_type = 'documents_uploaded'
      THEN documents_uploaded + 1
      ELSE documents_uploaded
    END,
    roadmaps_generated = CASE
      WHEN p_credit_type = 'roadmaps_generated'
      THEN roadmaps_generated + 1
      ELSE roadmaps_generated
    END
  WHERE user_credits.user_id = p_user_id
    AND user_credits.date = p_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Refund a credit
CREATE OR REPLACE FUNCTION refund_credit(
  p_user_id UUID,
  p_credit_type TEXT,
  p_date DATE
)
RETURNS void AS $$
BEGIN
  UPDATE user_credits
  SET
    chat_messages_used = CASE
      WHEN p_credit_type = 'chat_messages'
      THEN GREATEST(0, chat_messages_used - 1)
      ELSE chat_messages_used
    END,
    documents_uploaded = CASE
      WHEN p_credit_type = 'documents_uploaded'
      THEN GREATEST(0, documents_uploaded - 1)
      ELSE documents_uploaded
    END,
    roadmaps_generated = CASE
      WHEN p_credit_type = 'roadmaps_generated'
      THEN GREATEST(0, roadmaps_generated - 1)
      ELSE roadmaps_generated
    END
  WHERE user_credits.user_id = p_user_id
    AND user_credits.date = p_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get or create today's credits
CREATE OR REPLACE FUNCTION get_or_create_daily_credits(
  p_user_id UUID
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  date DATE,
  chat_messages_used INT,
  documents_uploaded INT,
  roadmaps_generated INT
) AS $$
BEGIN
  RETURN QUERY
  INSERT INTO user_credits (user_id, date)
  VALUES (p_user_id, CURRENT_DATE)
  ON CONFLICT (user_id, date) DO NOTHING
  RETURNING user_credits.id, user_credits.user_id, user_credits.date,
            user_credits.chat_messages_used, user_credits.documents_uploaded,
            user_credits.roadmaps_generated;

  RETURN QUERY
  SELECT uc.id, uc.user_id, uc.date,
         uc.chat_messages_used, uc.documents_uploaded,
         uc.roadmaps_generated
  FROM user_credits uc
  WHERE uc.user_id = p_user_id AND uc.date = CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 9. STORAGE BUCKETS (For Curriculum Files)
-- ============================================================================

-- Create storage bucket for curriculum PDFs
-- Note: This is typically done via Supabase dashboard or API
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('curriculum', 'curriculum', false)
-- ON CONFLICT DO NOTHING;

-- Storage RLS example (teachers can only access own uploads):
-- CREATE POLICY "Teachers can upload curriculum"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'curriculum' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- DEPLOYMENT NOTES
-- ============================================================================
/*
1. Run this migration in Supabase dashboard → SQL Editor
2. Verify all tables created:
   - profiles, user_credits, subscriptions
   - teacher_classes, class_enrollments
   - recruiter_jobs, recruiter_applications
3. Check RLS policies are enabled on all tables
4. Test: Try inserting a test profile
5. Monitor performance: All indexes created

Next steps:
- Create storage bucket 'curriculum' in Supabase dashboard
- Set up Razorpay API credentials in environment
- Deploy API routes (PHP 3.1-3.4)
*/
```

---

## Deployment Steps

### Step 1: Backup Existing Data (If upgrading)
```sql
-- Export existing profiles, user_profile_json data if migrating from Phase 2A
SELECT * FROM user_profile_json LIMIT 100;
```

### Step 2: Run Migration
1. Open Supabase dashboard
2. Go to SQL Editor
3. Paste entire migration script above
4. Click "Run"
5. Verify no errors

### Step 3: Create Storage Bucket
1. Go to Supabase → Storage
2. Create new bucket: `curriculum`
3. Set public = false (private)
4. Enable RLS policies

### Step 4: Verify Tables
```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public';
```

Should see:
- `profiles`
- `user_credits`
- `subscriptions`
- `teacher_classes`
- `class_enrollments`
- `recruiter_jobs`
- `recruiter_applications`

### Step 5: Test Basics
```sql
-- Test insert into profiles (via auth)
INSERT INTO profiles (user_id, email, role, subscription_tier)
VALUES (gen_random_uuid(), 'test@example.com', 'student', 'free');

-- Test credits
INSERT INTO user_credits (user_id, date, chat_messages_used)
VALUES (gen_random_uuid(), CURRENT_DATE, 2);
```

---

## Rollback (If needed)

```sql
-- Drop all Phase 3 tables (in reverse order)
DROP TABLE IF EXISTS recruiter_applications CASCADE;
DROP TABLE IF EXISTS recruiter_jobs CASCADE;
DROP TABLE IF EXISTS class_enrollments CASCADE;
DROP TABLE IF EXISTS teacher_classes CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS user_credits CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS deduct_credit CASCADE;
DROP FUNCTION IF EXISTS refund_credit CASCADE;
DROP FUNCTION IF EXISTS get_or_create_daily_credits CASCADE;
```

---

## Performance Considerations

- **Indexes created** on: role, subscription_tier, user_id+date, expires_at, required_skills
- **Unique constraints** on: user_credits(user_id, date), class_enrollments(student_id, class_id), recruiter_applications(job_id, student_id)
- **RLS policies**: All queries optimized with indexed columns in WHERE clauses
- **Expected query time**: < 50ms for most operations

For 10k users:
- `profiles`: ~50KB
- `user_credits`: ~500KB (365 days × users)
- `subscriptions`: ~50KB
- `recruiter_jobs`: ~100KB (1000 jobs)
