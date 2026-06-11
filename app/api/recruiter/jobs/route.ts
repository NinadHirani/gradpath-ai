import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/recruiter/jobs — List jobs for the current recruiter
 * POST /api/recruiter/jobs — Create a new job posting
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

    const { data: jobs, error } = await supabaseAdmin!
      .from('recruiter_jobs')
      .select('*')
      .eq('recruiter_id', auth.userId)
      .order('posted_at', { ascending: false });

    if (error) {
      console.error('[Recruiter/Jobs] Fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
    }

    return NextResponse.json({ jobs: jobs || [] });
  } catch (error) {
    console.error('[Recruiter/Jobs] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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

    const { title, company, description, required_skills, location, salary_range } = await req.json();

    if (!title || !company) {
      return NextResponse.json({ error: 'Title and company are required' }, { status: 400 });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30-day listing

    const { data: job, error } = await supabaseAdmin!
      .from('recruiter_jobs')
      .insert({
        recruiter_id: auth.userId,
        title,
        company,
        description: description || '',
        required_skills: required_skills || [],
        location: location || '',
        salary_range: salary_range || '',
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('[Recruiter/Jobs] Create error:', error);
      return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
    }

    return NextResponse.json({ success: true, job }, { status: 201 });
  } catch (error) {
    console.error('[Recruiter/Jobs] POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
