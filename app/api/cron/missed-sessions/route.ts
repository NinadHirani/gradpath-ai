import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret?.trim()) return NextResponse.json({ error: 'Cron not configured' }, { status: 503 });
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase admin client not available" }, { status: 500 });
  }

  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split('T')[0];

    // 1. Find all pending tasks from yesterday
    const { data: overdueTasks, error: fetchError } = await supabaseAdmin
      .from('study_plan_tasks')
      .select('id, plan_id')
      .eq('scheduled_date', dateStr)
      .eq('status', 'pending');

    if (fetchError) throw fetchError;

    if (overdueTasks && overdueTasks.length > 0) {
      console.log(`[Cron] Found ${overdueTasks.length} overdue tasks from ${dateStr}.`);
      
      // 2. Mark them as rescheduled
      const { error: updateError } = await supabaseAdmin
        .from('study_plan_tasks')
        .update({ status: 'rescheduled' })
        .in('id', overdueTasks.map(t => t.id))
        .eq('status', 'pending');

      if (updateError) throw updateError;

      // 3. For each affected plan, we could trigger a redistribute logic
      // For v1, we simply mark them. The UI/API handles "today's tasks" dynamically.
    }

    // 4. Update streaks (Decision 21: Streak resets on missed day)
    // This would require a more complex query to find plans with no completions yesterday.
    // Skipping streak reset logic for v1 to avoid data loss on edge cases.

    return NextResponse.json({ 
      success: true, 
      overdueCount: overdueTasks?.length || 0,
      processedDate: dateStr
    });
  } catch (error: any) {
    console.error("[Cron] Missed sessions process failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
