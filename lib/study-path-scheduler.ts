import { 
  StudyPlan, 
  StudyPlanTopic, 
  StudyPlanTask, 
  TaskType, 
  RescheduleTrigger 
} from "./study-path-types";

export interface ScheduledTask extends Partial<StudyPlanTask> {
  topicName?: string;
}

/**
 * Build initial study timeline
 * Following spec Section 5.6 structure
 */
export function buildTimeline(
  topics: StudyPlanTopic[],
  examDate: Date,
  dailyHours: number,
  confidence: string = 'medium'
): ScheduledTask[] {
  const tasks: ScheduledTask[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const daysAvailable = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysAvailable <= 0) return [];

  // Confidence multiplier (Spec 5.3)
  const confidenceMultiplier = confidence === 'high' ? 0.7 : (confidence === 'low' ? 1.4 : 1.0);
  
  // Sort topics by priority score (calculated in engine)
  const sortedTopics = [...topics].sort((a, b) => b.priorityScore - a.priorityScore);

  // Timeline split percentages (Spec 5.6)
  const learnDaysLimit = Math.floor(daysAvailable * 0.7);
  
  let currentDayOffset = 0;
  let tasksScheduledToday = 0;
  const maxTasksPerDay = Math.max(2, Math.floor(dailyHours * 1.5)); // ~45 mins per task

  // 1. Learning Phase (prioritized topics)
  for (const topic of sortedTopics) {
    const coreTasks: TaskType[] = ['learn', 'practice', 'quiz'];
    
    for (const type of coreTasks) {
      if (currentDayOffset >= learnDaysLimit) break;

      const scheduledDate = new Date(today);
      scheduledDate.setDate(today.getDate() + currentDayOffset);
      
      tasks.push({
        planId: topic.planId,
        topicId: topic.id,
        taskType: type,
        scheduledDate: scheduledDate.toISOString().split('T')[0],
        durationMinutes: 30 * confidenceMultiplier,
        status: 'pending'
      });

      tasksScheduledToday++;
      
      if (tasksScheduledToday >= maxTasksPerDay) {
        currentDayOffset++;
        tasksScheduledToday = 0;

        // Insert revision day every 5th day (Spec 5.6)
        if (currentDayOffset % 5 === 0 && currentDayOffset < learnDaysLimit) {
          const revDate = new Date(today);
          revDate.setDate(today.getDate() + currentDayOffset);
          tasks.push({
            planId: topic.planId,
            topicId: topic.id, // Linked to last topic for context
            taskType: 'review',
            scheduledDate: revDate.toISOString().split('T')[0],
            durationMinutes: 45,
            status: 'pending'
          });
          currentDayOffset++;
        }
      }
    }
  }

  // 2. Mock Tests (at 70%, 85%, 95%)
  const mockTestDays = [
    Math.floor(daysAvailable * 0.7),
    Math.floor(daysAvailable * 0.85),
    Math.floor(daysAvailable * 0.95)
  ];

  mockTestDays.forEach(day => {
    if (day >= daysAvailable) return;
    const testDate = new Date(today);
    testDate.setDate(today.getDate() + day);
    
    tasks.push({
      planId: topics[0]?.planId,
      topicId: sortedTopics[0]?.id, // Mock tests cover all, link to first for schema
      taskType: 'mock_test',
      scheduledDate: testDate.toISOString().split('T')[0],
      durationMinutes: 120,
      status: 'pending'
    });
  });

  return tasks;
}

/**
 * Reschedule tasks (Silent rescheduling - Decision 18)
 */
export function reschedule(
  plan: StudyPlan,
  tasks: StudyPlanTask[],
  trigger: RescheduleTrigger
): ScheduledTask[] {
  // Logic to move pending tasks forward
  // For v1: Find all 'pending' tasks before today and move them to today/tomorrow
  const today = new Date().toISOString().split('T')[0];
  const overdueTasks = tasks.filter(t => t.status === 'pending' && t.scheduledDate < today);
  
  if (overdueTasks.length === 0) return [];

  return overdueTasks.map((t, i) => ({
    ...t,
    scheduledDate: today, // Simple move to today
    status: 'pending'
  }));
}
