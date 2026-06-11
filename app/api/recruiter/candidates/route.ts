import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/recruiter/candidates — Browse students who opted in for recruiter visibility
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

    // Fetch students who opted in
    const { data: candidates, error } = await supabaseAdmin!
      .from('user_profiles')
      .select('user_id, email, created_at')
      .eq('role', 'student')
      .eq('show_to_recruiters', true)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[Recruiter/Candidates] Fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch candidates' }, { status: 500 });
    }

    return NextResponse.json({ candidates: candidates || [] });
  } catch (error) {
    console.error('[Recruiter/Candidates] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
