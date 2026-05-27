import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * POST /api/student/join-class
 * Allows a student to join a class using an access code
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;
    const { accessCode } = await req.json();

    if (!accessCode) {
      return NextResponse.json({ error: 'Access code is required' }, { status: 400 });
    }

    // 1. Find the class by access code
    const { data: classData, error: classError } = await supabaseAdmin!
      .from('classes')
      .select('id, name')
      .eq('access_code', accessCode.toUpperCase())
      .single();

    if (classError || !classData) {
      return NextResponse.json({ error: 'Invalid access code' }, { status: 404 });
    }

    // 2. Check if student is already enrolled
    const { data: existing } = await supabaseAdmin!
      .from('class_enrollments')
      .select('id')
      .eq('class_id', classData.id)
      .eq('student_id', userId)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'You are already enrolled in this class' }, { status: 400 });
    }

    // 3. Enroll student
    const { error: enrollError } = await supabaseAdmin!
      .from('class_enrollments')
      .insert({
        class_id: classData.id,
        student_id: userId,
      });

    if (enrollError) {
      console.error('[/api/student/join-class] Enroll error:', enrollError);
      return NextResponse.json({ error: 'Failed to join class' }, { status: 500 });
    }

    return NextResponse.json({
      message: `Successfully joined ${classData.name}`,
      className: classData.name,
      classId: classData.id
    });
  } catch (error) {
    console.error('[/api/student/join-class] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
