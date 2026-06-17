import { supabase, supabaseAdmin } from "./supabase";
import { extractTopicsFromChunks } from "./topic-extractor";
import { buildTimeline } from "./study-path-scheduler";
import { StudyPlan, StudyPlanTopic, StudyPlanTask } from "./study-path-types";

export interface PlanGenerationInput {
  userId: string;
  examName: string;
  examDate: string;
  targetGrade: string;
  dailyStudyHours: number;
  confidence?: string;
  documentIds?: string[];
  weakTopics?: string[];
  strongTopics?: string[];
}

/**
 * Generate full study plan
 */
export async function generateStudyPlan(input: PlanGenerationInput): Promise<string> {
  const { userId, examName, examDate, targetGrade, dailyStudyHours, confidence = 'medium', documentIds = [] } = input;
  const db = supabaseAdmin || supabase;

  // 1. Create the plan record
  const { data: plan, error: planError } = await db
    .from('study_plans')
    .insert({
      user_id: userId,
      exam_name: examName,
      exam_date: examDate,
      target_grade: targetGrade,
      daily_study_hours: dailyStudyHours,
      status: 'active'
    })
    .select()
    .single();

  if (planError) {
    console.error("[StudyPathEngine] Error creating plan:", planError);
    throw planError;
  }

  const planId = plan.id;

  // 2. Extract topics
  let extractedTopics: Partial<StudyPlanTopic>[] = [];
  
  if (documentIds.length > 0) {
    // Get chunks for these documents
    const { data: chunks, error: chunkError } = await db
      .from('document_chunks')
      .select('content')
      .in('document_id', documentIds)
      .limit(20); // broad query limit (Spec 11)

    if (!chunkError && chunks) {
      extractedTopics = await extractTopicsFromChunks(chunks.map(c => c.content));
    }
  }

  // Fallback to basic topics if none extracted or no documents
  if (extractedTopics.length === 0) {
    extractedTopics = [
      { name: "Introduction to " + examName, difficultyScore: 0.3 },
      { name: "Core Concepts", difficultyScore: 0.6 },
      { name: "Advanced Applications", difficultyScore: 0.9 },
      { name: "Mock Test & Revision", difficultyScore: 0.5 }
    ];
  }

  // 3. Save topics and calculate priority
  const topicsToInsert = extractedTopics.map((t, index) => ({
    plan_id: planId,
    document_id: documentIds[0] || null, // Link to first doc for now
    name: t.name,
    unit: (t as any).unit || "General",
    subtopics: (t as any).subtopics || [],
    order_index: index,
    difficulty_score: t.difficultyScore || 0.5,
    priority_score: t.difficultyScore || 0.5, // Simplified priority for v1
    status: 'pending'
  }));

  const { data: savedTopics, error: topicsError } = await db
    .from('study_plan_topics')
    .insert(topicsToInsert)
    .select();

  if (topicsError) {
    console.error("[StudyPathEngine] Error saving topics:", topicsError);
    throw topicsError;
  }

  // 4. Build timeline
  const scheduledTasks = buildTimeline(
    savedTopics as StudyPlanTopic[],
    new Date(examDate),
    dailyStudyHours,
    confidence
  );

  // 5. Save tasks
  const tasksToInsert = scheduledTasks.map(task => ({
    plan_id: planId,
    topic_id: task.topicId,
    task_type: task.taskType,
    scheduled_date: task.scheduledDate,
    duration_minutes: task.durationMinutes,
    status: 'pending'
  }));

  const { error: tasksError } = await db
    .from('study_plan_tasks')
    .insert(tasksToInsert);

  if (tasksError) {
    console.error("[StudyPathEngine] Error saving tasks:", tasksError);
    throw tasksError;
  }

  return planId;
}

/**
 * Generate a simple fallback plan when no materials are uploaded
 */
export async function generateFallbackPlan(
  userId: string,
  subjectName: string,
  examDate: string
): Promise<string> {
  return generateStudyPlan({
    userId,
    examName: subjectName,
    examDate,
    targetGrade: 'A',
    dailyStudyHours: 2,
    documentIds: []
  });
}
