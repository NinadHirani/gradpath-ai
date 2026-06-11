import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/teacher/analytics — Aggregate analytics across all students
 * Returns: total students, common weak areas, active students (last 7 days)
 */

export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    // Verify teacher role
    const { data: profile } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', auth.userId)
      .single();

    if (!profile || !['teacher', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Unauthorized — teacher role required' }, { status: 403 });
    }

    // Count total students
    const { count: totalStudents } = await supabaseAdmin!
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student');

    // Get active students (interacted in last 7 days via user_credits)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { count: activeStudents } = await supabaseAdmin!
      .from('user_credits')
      .select('user_id', { count: 'exact', head: true })
      .gte('date', sevenDaysAgo.toISOString().split('T')[0]);

    // Get total chat messages used across all students today
    const today = new Date().toISOString().split('T')[0];
    const { data: todayCredits } = await supabaseAdmin!
      .from('user_credits')
      .select('chat_messages_used, documents_uploaded, roadmaps_generated')
      .eq('date', today);

    const todayStats = (todayCredits || []).reduce(
      (acc, row) => ({
        totalChats: acc.totalChats + (row.chat_messages_used || 0),
        totalDocuments: acc.totalDocuments + (row.documents_uploaded || 0),
        totalRoadmaps: acc.totalRoadmaps + (row.roadmaps_generated || 0),
      }),
      { totalChats: 0, totalDocuments: 0, totalRoadmaps: 0 }
    );

    // Get premium vs free distribution
    const { data: tierDistribution } = await supabaseAdmin!
      .from('user_profiles')
      .select('subscription_tier')
      .eq('role', 'student');

    const tiers = (tierDistribution || []).reduce(
      (acc: Record<string, number>, row) => {
        const tier = row.subscription_tier || 'free';
        acc[tier] = (acc[tier] || 0) + 1;
        return acc;
      },
      {}
    );

    return NextResponse.json({
      totalStudents: totalStudents || 0,
      activeStudents: activeStudents || 0,
      todayStats,
      tierDistribution: tiers,
    });
  } catch (error) {
    console.error('[Teacher/Analytics] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
