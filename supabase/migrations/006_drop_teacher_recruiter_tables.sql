-- ====================================================================
-- MIGRATION 007: Drop Teacher, Recruiter, and Messaging Legacy Tables
-- ====================================================================
-- This migration cleanly drops tables associated with the removed
-- Teacher, Classroom, Messaging, and Recruiter features.
-- It also drops the unused `show_to_recruiters` column from user profile tables.

-- 1. Drop Classroom & Messaging Tables (in order of foreign key dependencies)
DROP TABLE IF EXISTS class_messages CASCADE;
DROP TABLE IF EXISTS class_enrollments CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS teacher_classes CASCADE;
DROP TABLE IF EXISTS institute_licenses CASCADE;

-- 2. Drop Recruiter Tables
DROP TABLE IF EXISTS recruiter_applications CASCADE;
DROP TABLE IF EXISTS recruiter_jobs CASCADE;

-- 3. Drop `show_to_recruiters` column from profile tables if present
DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_profiles' AND column_name = 'show_to_recruiters') THEN
        ALTER TABLE user_profiles DROP COLUMN show_to_recruiters CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'show_to_recruiters') THEN
        ALTER TABLE profiles DROP COLUMN show_to_recruiters CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'student_profiles' AND column_name = 'show_to_recruiters') THEN
        ALTER TABLE student_profiles DROP COLUMN show_to_recruiters CASCADE;
    END IF;
END $$;
