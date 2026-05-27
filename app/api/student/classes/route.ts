import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/student/classes
 * List all classes the authenticated student is enrolled in
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;

    // Fetch enrollments with class details
    const { data: enrollments, error } = await supabaseAdmin!
      .from('class_enrollments')
      .select(`
        enrolled_at,
        class:classes!inner (
          id,
          name,
          teacher_id
        )
      `)
      .eq('student_id', userId);

    if (error) {
      console.error('[/api/student/classes] Fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch enrolled classes' }, { status: 500 });
    }

    return NextResponse.json({
      classes: enrollments.map((e: any) => ({
        id: e.class.id,
        name: e.class.name,
        enrolled_at: e.enrolled_at
      }))
    });
  } catch (error) {
    console.error('[/api/student/classes] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
