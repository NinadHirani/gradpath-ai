import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/recruiter/applications — List applications for the recruiter's jobs
 * POST /api/recruiter/applications — Student applies to a job
 */

export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    // Verify recruiter role
    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', auth.userId)
      .single();

    if (!profile || !['recruiter', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Unauthorized — recruiter role required' }, { status: 403 });
    }

    // Get all applications for this recruiter's jobs
    const { data: applications, error } = await supabaseAdmin!
      .from('recruiter_applications')
      .select(`
        id, applied_at, status, cover_note,
        recruiter_jobs!inner ( id, title, company, recruiter_id ),
        student:user_profiles!student_id ( email )
      `)
      .eq('recruiter_jobs.recruiter_id', auth.userId)
      .order('applied_at', { ascending: false });

    if (error) {
      console.error('[Recruiter/Applications] Fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
    }

    return NextResponse.json({ applications: applications || [] });
  } catch (error) {
    console.error('[Recruiter/Applications] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    // Verify student role
    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', auth.userId)
      .single();

    if (!profile || profile.role !== 'student') {
      return NextResponse.json({ error: 'Only students can apply to jobs' }, { status: 403 });
    }

    const { job_id, cover_note } = await req.json();

    if (!job_id) {
      return NextResponse.json({ error: 'job_id is required' }, { status: 400 });
    }

    // Check if already applied
    const { data: existing } = await supabaseAdmin!
      .from('recruiter_applications')
      .select('id')
      .eq('job_id', job_id)
      .eq('student_id', auth.userId)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'You have already applied to this job' }, { status: 409 });
    }

    const { data: application, error } = await supabaseAdmin!
      .from('recruiter_applications')
      .insert({
        job_id,
        student_id: auth.userId,
        cover_note: cover_note || '',
      })
      .select()
      .single();

    if (error) {
      console.error('[Recruiter/Applications] Create error:', error);
      return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
    }

    return NextResponse.json({ success: true, application }, { status: 201 });
  } catch (error) {
    console.error('[Recruiter/Applications] POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
