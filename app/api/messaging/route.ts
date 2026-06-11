import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/messaging?classId=[id]&type=[type]
 * Fetch messages for a specific class.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');
    const type = searchParams.get('type'); // 'announcement' or 'question'

    if (!classId) {
      return NextResponse.json({ error: 'Missing classId' }, { status: 400 });
    }

    // Check if user is enrolled or is the teacher
    const { data: enrollment } = await supabaseAdmin!
      .from('class_enrollments')
      .select('*')
      .eq('class_id', classId)
      .eq('student_id', auth.userId)
      .single();

    const { data: classData } = await supabaseAdmin!
      .from('classes')
      .select('*')
      .eq('id', classId)
      .eq('teacher_id', auth.userId)
      .single();

    if (!enrollment && !classData) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Build query
    let query = supabaseAdmin!
      .from('class_messages')
      .select(`
        *,
        sender:user_profiles!sender_id (
          full_name,
          email
        )
      `)
      .eq('class_id', classId)
      .order('created_at', { ascending: false });

    if (type) {
      query = query.eq('message_type', type);
    }

    const { data: messages, error } = await query;

    if (error) throw error;

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('[/api/messaging] GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/messaging
 * Send a message (Announcement, Question, or Answer)
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const { classId, content, messageType, parentId } = await req.json();

    if (!classId || !content || !messageType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify role permissions
    // Only teachers can post announcements
    if (messageType === 'announcement') {
      const { data: classData } = await supabaseAdmin!
        .from('classes')
        .select('*')
        .eq('id', classId)
        .eq('teacher_id', auth.userId)
        .single();

      if (!classData) {
        return NextResponse.json({ error: 'Only teachers can post announcements' }, { status: 403 });
      }
    } else {
      // Students must be enrolled to post questions/answers
      const { data: enrollment } = await supabaseAdmin!
        .from('class_enrollments')
        .select('*')
        .eq('class_id', classId)
        .eq('student_id', auth.userId)
        .single();

      // Check if they are the teacher (teachers can also answer questions)
      const { data: classData } = await supabaseAdmin!
        .from('classes')
        .select('*')
        .eq('id', classId)
        .eq('teacher_id', auth.userId)
        .single();

      if (!enrollment && !classData) {
        return NextResponse.json({ error: 'You must be enrolled to participate' }, { status: 403 });
      }
    }

    const { data: message, error } = await supabaseAdmin!
      .from('class_messages')
      .insert({
        class_id: classId,
        sender_id: auth.userId,
        content,
        message_type: messageType,
        parent_id: parentId || null
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ message });
  } catch (error) {
    console.error('[/api/messaging] POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
