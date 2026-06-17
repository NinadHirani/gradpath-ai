/**
 * Study Path Types
 */

export type TaskType = 'learn' | 'practice' | 'quiz' | 'review' | 'mock_test';
export type TaskStatus = 'pending' | 'completed' | 'skipped' | 'rescheduled';
export type PlanStatus = 'active' | 'completed' | 'paused' | 'archived';
export type RescheduleTrigger = 'missed_session' | 'poor_quiz' | 'early_completion' | 'exam_date_changed';

export interface StudyPlan {
  id: string;
  userId: string;
  examName: string;
  examDate: string;
  targetGrade?: string;
  dailyStudyHours: number;
  status: PlanStatus;
  readinessScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudyPlanTopic {
  id: string;
  planId: string;
  documentId?: string;
  name: string;
  unit?: string;
  subtopics: any[];
  orderIndex: number;
  difficultyScore: number;
  priorityScore: number;
  status: 'pending' | 'in_progress' | 'completed';
  masteryLevel: number;
}

export interface StudyPlanTask {
  id: string;
  planId: string;
  topicId: string;
  taskType: TaskType;
  scheduledDate: string;
  durationMinutes: number;
  status: TaskStatus;
  score?: number;
}

export interface TopicNote {
  id: string;
  topicId: string;
  content: string;
}

export interface PlanProgress {
  id: string;
  planId: string;
  date: string;
  tasksCompleted: number;
  tasksTotal: number;
  readinessScore: number;
  streak: number;
}

export interface TopicDiff {
  added: Partial<StudyPlanTopic>[];
  modified: Partial<StudyPlanTopic>[];
  removed: string[]; // topic IDs
}

/**
 * Utility: Map quiz score (0-100) to SRS quality (1-5)
 * Decision 19: 90+ -> 5, 80+ -> 4, 70+ -> 3, 60+ -> 2, <60 -> 1
 */
export function mapQuizScoreToSRSQuality(score: number): number {
  if (score >= 90) return 5;
  if (score >= 80) return 4;
  if (score >= 70) return 3;
  if (score >= 60) return 2;
  return 1;
}

/**
 * Utility: Check if a topic is "complete"
 * Decision 14: Any 2 of 3 core tasks (learn, practice, quiz) complete
 */
export function checkTopicCompletion(tasks: StudyPlanTask[]): boolean {
  const completedTypes = tasks
    .filter(t => t.status === 'completed')
    .map(t => t.taskType);
  
  const coreTypes = ['learn', 'practice', 'quiz'];
  const completedCoreCount = coreTypes.filter(type => completedTypes.includes(type as TaskType)).length;
  
  return completedCoreCount >= 2;
}
