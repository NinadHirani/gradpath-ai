
-- =============================================
-- PHASE 4: TEACHER DASHBOARD & INSTITUTE
-- =============================================

-- Institute Licenses (Already exists in schema.sql, but ensuring here)
CREATE TABLE IF NOT EXISTS institute_licenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  institute_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  license_type TEXT DEFAULT 'trial', -- 'trial', 'basic', 'premium'
  seats INTEGER DEFAULT 30,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Classes Table
CREATE TABLE IF NOT EXISTS classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id TEXT NOT NULL, -- auth.uid()
  institute_id UUID REFERENCES institute_licenses(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  access_code TEXT UNIQUE NOT NULL, -- 6-8 digit code for students to join
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Class Enrollments (Students in classes)
CREATE TABLE IF NOT EXISTS class_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL, -- auth.uid()
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(class_id, student_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classes_access_code ON classes(access_code);
CREATE INDEX IF NOT EXISTS idx_class_enrollments_class_id ON class_enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_class_enrollments_student_id ON class_enrollments(student_id);
