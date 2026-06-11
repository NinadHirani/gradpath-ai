import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/teacher/classes/[id]
 * Get class details and list of enrolled students
 */
export async function GET(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;
    const rawParams = context.params as any;
    const resolvedParams = typeof rawParams?.then === 'function' ? await rawParams : rawParams;
    const classId = resolvedParams.id as string;

    // Check if user is the owner teacher
    const { data: classData, error: classError } = await supabaseAdmin!
      .from('classes')
      .select('*')
      .eq('id', classId)
      .eq('teacher_id', userId)
      .single();

    if (classError || !classData) {
      return NextResponse.json({ error: 'Class not found or unauthorized' }, { status: 404 });
    }

    // Fetch enrolled students
    // We join class_enrollments with profiles to get student emails/info
    const { data: enrollments, error: enrollError } = await supabaseAdmin!
      .from('class_enrollments')
      .select(`
        enrolled_at,
        student:user_profiles!inner (
          user_id,
          email,
          subscription_tier,
          learning_patterns
        )
      `)
      .eq('class_id', classId);

    if (enrollError) {
      console.error('[/api/teacher/classes/[id]] Enroll fetch error:', enrollError);
      return NextResponse.json({ error: 'Failed to fetch enrolled students' }, { status: 500 });
    }

    return NextResponse.json({
      class: classData,
      students: enrollments.map((e: any) => ({
        ...e.student,
        enrolled_at: e.enrolled_at
      }))
    });
  } catch (error) {
    console.error('[/api/teacher/classes/[id]] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/teacher/classes/[id]
 * Delete a class
 */
export async function DELETE(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;
    const rawParams = context.params as any;
    const resolvedParams = typeof rawParams?.then === 'function' ? await rawParams : rawParams;
    const classId = resolvedParams.id as string;

    const { error: deleteError } = await supabaseAdmin!
      .from('classes')
      .delete()
      .eq('id', classId)
      .eq('teacher_id', userId);

    if (deleteError) {
      console.error('[/api/teacher/classes/[id]] Delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete class' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Class deleted successfully' });
  } catch (error) {
    console.error('[/api/teacher/classes/[id]] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
