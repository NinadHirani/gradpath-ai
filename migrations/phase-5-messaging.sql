-- Phase 5: Messaging & Communication Hub
-- This migration adds support for class broadcasts, Q&A threads, and real-time messaging.

-- Table for storing class-specific messages (Announcements, Questions, Answers)
CREATE TABLE IF NOT EXISTS class_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id),
    content TEXT NOT NULL,
    message_type TEXT NOT NULL CHECK (message_type IN ('announcement', 'question', 'answer')),
    parent_id UUID REFERENCES class_messages(id) ON DELETE CASCADE, -- For threading (e.g., answer to a question)
    is_pinned BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE class_messages ENABLE ROW LEVEL SECURITY;

-- Policies for class_messages
-- 1. Teachers can do everything in their own classes
CREATE POLICY "Teachers can manage messages in their classes"
ON class_messages
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM classes
        WHERE classes.id = class_messages.class_id
        AND classes.teacher_id = auth.uid()
    )
);

-- 2. Students can view messages in classes they are enrolled in
CREATE POLICY "Students can view messages in enrolled classes"
ON class_messages
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM class_enrollments
        WHERE class_enrollments.class_id = class_messages.class_id
        AND class_enrollments.student_id = auth.uid()
    )
);

-- 3. Students can post questions/answers in enrolled classes
CREATE POLICY "Students can post in enrolled classes"
ON class_messages
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM class_enrollments
        WHERE class_enrollments.class_id = class_id
        AND class_enrollments.student_id = auth.uid()
    )
    AND message_type IN ('question', 'answer') -- Students cannot post announcements
);

-- Indexing for performance
CREATE INDEX IF NOT EXISTS idx_class_messages_class_id ON class_messages(class_id);
CREATE INDEX IF NOT EXISTS idx_class_messages_parent_id ON class_messages(parent_id);
CREATE INDEX IF NOT EXISTS idx_class_messages_type ON class_messages(message_type);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_class_messages_updated_at
    BEFORE UPDATE ON class_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
