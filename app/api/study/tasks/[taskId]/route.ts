import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabase } from "@/lib/supabase";
import { mapQuizScoreToSRSQuality, checkTopicCompletion } from "@/lib/study-path-types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;
  const { taskId } = await params;

  const body = await req.json();
  const { status, score } = body;

  // 1. Update task status
  const { data: task, error: updateError } = await supabase
    .from('study_plan_tasks')
    .update({ 
      status, 
      score,
      completed_at: status === 'completed' ? new Date().toISOString() : null
    })
    .eq('id', taskId)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  // 2. If quiz: map score to SRS quality (Decision 19)
  if (task.task_type === 'quiz' && score !== undefined) {
    const quality = mapQuizScoreToSRSQuality(score);
    // Here we would call lib/srs-engine.ts processReviewFeedback
    // For now, let's just log it
    console.log(`[TaskUpdate] Quiz completed with score ${score}, SRS quality: ${quality}`);
  }

  // 3. Check topic completion (Decision 14)
  const { data: topicTasks } = await supabase
    .from('study_plan_tasks')
    .select('*')
    .eq('topic_id', task.topic_id);
  
  if (topicTasks && checkTopicCompletion(topicTasks)) {
    await supabase
      .from('study_plan_topics')
      .update({ status: 'completed' })
      .eq('id', task.topic_id);
  }

  // 4. If quiz score < 60%: Trigger reschedule (Decision 18)
  if (task.task_type === 'quiz' && score < 60) {
    // Call reschedule API or logic
    console.log(`[TaskUpdate] Quiz score < 60%, trigger rescheduling for plan ${task.plan_id}`);
  }

  return NextResponse.json({ success: true, task });
}
