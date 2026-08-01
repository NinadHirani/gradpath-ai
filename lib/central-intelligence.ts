import {
  getStudentProfile,
  getWeakAreas,
  getStrongAreas,
  getLearningStats,
} from "@/lib/student-memory";
import { getUserProfile } from "@/lib/user-profile-json";
import { parseAcademicContext } from "@/lib/context-engine";
import { getDueReviews, type SRSItem } from "@/lib/srs-engine";
import { getPYQStore } from "@/lib/pyq/store";
import { generateExamStrategy, getTopicFrequencies } from "@/lib/pyq/analyzer";
import { retrieveContext, type RAGConfig } from "@/lib/rag";
import { generateEmbedding } from "@/lib/embeddings";
import { getDashboardInsights, getUserInsights } from "@/lib/dashboard-store";
import { getActiveRoadmap, searchWeb } from "@/lib/copilot-engine";
import { getCareerProfile } from "@/lib/career-engine";
import { supabaseAdmin } from "@/lib/supabase";
import {
  getCached,
  hasInsightBeenShown,
  markInsightShown,
  setCached,
} from "@/lib/intelligence-cache";

type PrimaryIntent =
  | "explain_concept"
  | "exam_prep"
  | "generate_roadmap"
  | "daily_guidance"
  | "profile_inquiry"
  | "document_query"
  | "casual_conversation"
  | "unknown";

export type StudentEnergy = "chill" | "focused" | "stressed" | "confused";

export interface ExamCountdown {
  examDate: string | null;
  daysRemaining: number | null;
  isFinalDay: boolean;
  isUrgent: boolean; // <= 7 days
  isApproaching: boolean; // <= 14 days
}

export interface ProactiveInsight {
  type: "srs_due" | "high_exam_priority" | "weakness_detected" | "repeated_topic" | "onboarding";
  priority: "high" | "medium" | "low";
  emoji: string;
  message: string;
}

interface SessionIntelligenceCache {
  dueReviews?: SRSItem[];
}

export interface IntelligencePackage {
  message: string;
  userId: string;
  academicContext: ReturnType<typeof parseAcademicContext>;
  student: {
    name: string | null;
    university: string | null;
    weakAreas: string[];
    strongAreas: string[];
    totalInteractions: number;
    repeatedQuestions: string[];
  };
  exam: {
    hasData: boolean;
    strategy: string | null;
    topicFrequencies: Array<{ topic: string; frequency: number; percentage: number }>;
    relevanceScore: number;
    countdown: ExamCountdown;
  };
  dashboard: {
    learningVelocity: "up" | "down" | "stable" | null;
    retentionScore: number | null;
  } | null;
  activeRoadmap: {
    subject: string;
    currentUnit: number;
    totalUnits: number;
  } | null;
  careerProfile: {
    targetRole: string;
    alignedSubjects: string[];
    gapSkills: string[];
  } | null;
  studyPlan: {
    hasActivePlan: boolean;
    examName: string | null;
    daysRemaining: number | null;
    readinessScore: number | null;
    currentTopic: string | null;
  } | null;
  reviews: {
    dueCount: number;
    dueTopics: string[];
  };
  documents: {
    hasDocuments: boolean;
    retrievedText: string | null;
    sources: Array<{ documentName: string; chunkIndex: number; score: number }>;
  };
  proactiveInsights: ProactiveInsight[];
  primaryIntent: PrimaryIntent;
  intentConfidence: number;
  assemblyTimeMs: number;
  errors: string[];
  webCurriculumText?: string | null;
}

const INTENT_SIGNALS: Record<PrimaryIntent, { weight: number; keywords: string[] }> = {
  explain_concept: {
    weight: 1.0,
    keywords: ["what is", "explain", "how does", "difference between", "eli5"],
  },
  exam_prep: {
    weight: 1.2,
    keywords: ["exam", "pyq", "important topics", "marks", "pattern", "revision"],
  },
  generate_roadmap: {
    weight: 1.1,
    keywords: ["study plan", "roadmap", "schedule", "prepare for"],
  },
  daily_guidance: {
    weight: 1.3,
    keywords: [
      "what to study today",
      "what should i study today",
      "daily plan",
      "where to start",
      "today study plan",
      "study today",
    ],
  },
  profile_inquiry: {
    weight: 1.2,
    keywords: ["my weak areas", "my progress", "how am i doing"],
  },
  document_query: {
    weight: 1.5,
    keywords: ["in the document", "from the pdf", "uploaded", "the notes"],
  },
  casual_conversation: {
    weight: 2.0,
    keywords: [
      "hi",
      "hey",
      "hello",
      "yo",
      "sup",
      "what's up",
      "howdy",
      "good morning",
      "good evening",
      "hii",
      "heyy",
      "thanks",
      "ok",
    ],
  },
  unknown: {
    weight: 0.5,
    keywords: [],
  },
};

const DEFAULT_RAG_CONFIG: RAGConfig = {
  chunkSize: 800,
  chunkOverlap: 150,
  retrievalK: 8,
  similarityThreshold: 0.05,
};

const EXAM_KEYWORDS = [
  "exam",
  "important",
  "marks",
  "pyq",
  "paper",
  "weightage",
  "revision",
  "prepare",
  "pattern",
];

const NEGATIVE_SIGNALS: Partial<Record<PrimaryIntent, string[]>> = {
  exam_prep: [
    "sandwich",
    "food",
    "cook",
    "movie",
    "game",
    "music",
    "weather",
    "gym",
    "sleep",
    "dream",
  ],
  generate_roadmap: ["road trip", "travel", "directions", "map", "navigate"],
};

const CACHE_TTLS = {
  studentProfile: 5 * 60 * 1000,
  weakAreas: 5 * 60 * 1000,
  strongAreas: 5 * 60 * 1000,
  learningStats: 5 * 60 * 1000,
  jsonProfile: 10 * 60 * 1000,
  dueReviews: 60 * 1000,
  activeRoadmap: 10 * 60 * 1000,
  careerProfile: 10 * 60 * 1000,
  dashboardInsights: 5 * 60 * 1000,
  userInsights: 5 * 60 * 1000,
  studyPlan: 10 * 60 * 1000,
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function safeSettled<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === "fulfilled" ? result.value : fallback;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function tokenize(message: string): string[] {
  return message
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

function detectStudentEnergy(message: string): StudentEnergy {
  const lower = message.toLowerCase();
  const trimmed = message.trim();

  if (
    (trimmed.length > 5 && trimmed === trimmed.toUpperCase()) ||
    (lower.includes("help") && lower.includes("exam")) ||
    lower.includes("tomorrow") ||
    lower.includes("panic") ||
    lower.includes("i'm dead") ||
    lower.includes("failed")
  ) {
    return "stressed";
  }

  if (
    lower.includes("don't understand") ||
    lower.includes("dont get") ||
    lower.includes("makes no sense") ||
    lower.includes("what even is") ||
    lower.includes("i'm lost") ||
    lower.includes("confused")
  ) {
    return "confused";
  }

  if (
    message.length > 80 ||
    lower.includes("explain in detail") ||
    lower.includes("deep dive") ||
    lower.includes("thoroughly")
  ) {
    return "focused";
  }

  return "chill";
}

function computeExamCountdown(nextExamDate?: string): ExamCountdown {
  if (!nextExamDate) {
    return { examDate: null, daysRemaining: null, isFinalDay: false, isUrgent: false, isApproaching: false };
  }
  
  const date = new Date(nextExamDate);
  if (isNaN(date.getTime())) {
    return { examDate: null, daysRemaining: null, isFinalDay: false, isUrgent: false, isApproaching: false };
  }
  
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  
  const diffTime = date.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    examDate: nextExamDate,
    daysRemaining: daysRemaining >= 0 ? daysRemaining : null,
    isFinalDay: daysRemaining === 0,
    isUrgent: daysRemaining >= 0 && daysRemaining <= 7,
    isApproaching: daysRemaining > 7 && daysRemaining <= 14,
  };
}

function classifyIntent(message: string, hasDocuments: boolean): { intent: PrimaryIntent; confidence: number } {
  const normalized = message.toLowerCase().trim();

  // Catch high-confidence daily-planning phrasing early.
  if (
    (normalized.includes("today") && normalized.includes("study")) ||
    normalized.includes("what should i study") ||
    normalized.includes("daily plan")
  ) {
    return { intent: "daily_guidance", confidence: 0.92 };
  }

  const scores = new Map<PrimaryIntent, number>();

  for (const [intent, config] of Object.entries(INTENT_SIGNALS) as Array<
    [PrimaryIntent, { weight: number; keywords: string[] }]
  >) {
    let score = 0;
    for (const keyword of config.keywords) {
      if (normalized.includes(keyword)) {
        score += keyword.length * config.weight;
      }
    }
    scores.set(intent, score);
  }

  if (hasDocuments) {
    scores.set("document_query", (scores.get("document_query") || 0) + 0.3);
  }

  if (message.length < 25) {
    scores.set("casual_conversation", (scores.get("casual_conversation") || 0) + 0.4);
  }

  if (normalized.split(/\s+/).filter(Boolean).length <= 2) {
    scores.set("casual_conversation", (scores.get("casual_conversation") || 0) + 1.0);
  }

  for (const [intent, negatives] of Object.entries(NEGATIVE_SIGNALS) as Array<[PrimaryIntent, string[]]>) {
    if (negatives.some((keyword) => normalized.includes(keyword))) {
      scores.set(intent, (scores.get(intent) || 0) * 0.1);
    }
  }

  if (/\b(dbms|os|cn|java|python|dsa|networks|circuits)\b/i.test(message)) {
    scores.set("exam_prep", (scores.get("exam_prep") || 0) + 0.3);
    scores.set("explain_concept", (scores.get("explain_concept") || 0) + 0.2);
  }
  if (message.trim().endsWith("?")) {
    scores.set("explain_concept", (scores.get("explain_concept") || 0) + 0.2);
  }
  if (/\b(bro|man|lol|ngl|tbh|wtf|idk)\b/i.test(normalized)) {
    scores.set("casual_conversation", (scores.get("casual_conversation") || 0) + 0.5);
  }
  if (/\b(sem\s*\d+|unit\s*\d+)\b/i.test(normalized)) {
    scores.set("exam_prep", (scores.get("exam_prep") || 0) + 0.2);
    scores.set("generate_roadmap", (scores.get("generate_roadmap") || 0) + 0.2);
  }
  if (message.length > 10 && message.trim() === message.trim().toUpperCase()) {
    scores.set("exam_prep", (scores.get("exam_prep") || 0) + 0.4);
  }

  const scoreEntries = Array.from(scores.entries()).filter((entry) => entry[0] !== "unknown");
  const totalScore = scoreEntries.reduce((sum, [, score]) => sum + score, 0);
  const topEntry = scoreEntries.sort((a, b) => b[1] - a[1])[0];

  if (!topEntry || topEntry[1] <= 0) {
    if (message.length > 20) {
      return { intent: "explain_concept", confidence: 0.35 };
    }
    return { intent: "unknown", confidence: 0.2 };
  }

  const confidence = totalScore > 0 ? clamp(topEntry[1] / totalScore) : 0.2;
  if (confidence < 0.35) {
    return { intent: "explain_concept", confidence: 0.35 };
  }

  return {
    intent: topEntry[0],
    confidence,
  };
}

function computeExamRelevanceScore(message: string, strategy: string | null, subject: string | null): number {
  const lowered = message.toLowerCase();
  const matches = EXAM_KEYWORDS.filter((keyword) => lowered.includes(keyword)).length;
  let score = Math.min(matches / 4, 1);

  if (strategy) {
    score += 0.25;
  }
  if (subject && lowered.includes(subject.toLowerCase())) {
    score += 0.2;
  }

  return clamp(score);
}

function generateProactiveInsights(
  message: string,
  student: IntelligencePackage["student"],
  reviews: IntelligencePackage["reviews"],
  exam: IntelligencePackage["exam"],
  intent: PrimaryIntent,
  userId: string,
  sessionId?: string
): ProactiveInsight[] {
  if (student.totalInteractions === 0) {
    return [
      {
        type: "onboarding",
        priority: "high",
        emoji: "👋",
        message:
          "First session. Be welcoming and ask what subject they need help with plus their university.",
      },
    ];
  }

  if (intent === "casual_conversation") {
    if (reviews.dueCount > 0) {
      const shown = sessionId ? hasInsightBeenShown(userId, sessionId, "srs_due") : false;
      if (shown) return [];
      if (sessionId) markInsightShown(userId, sessionId, "srs_due");
      return [
        {
          type: "srs_due",
          priority: "low",
          emoji: "",
          message:
            "Casually mention they have a few things pending from last time. Keep it light, no urgency, no topic list.",
        },
      ];
      }

      if (exam.countdown.isUrgent) {
      const shown = sessionId ? hasInsightBeenShown(userId, sessionId, "high_exam_priority") : false;
      if (!shown) {
        if (sessionId) markInsightShown(userId, sessionId, "high_exam_priority");
        return [
          {
            type: "high_exam_priority",
            priority: "high",
            emoji: "🚨",
            message: `Exam is in ${exam.countdown.daysRemaining} days! Give a light nudge to focus on high-frequency PYQ topics and SRS reviews.`,
          },
        ];
      }
      }

      return [];
      }


  const insights: ProactiveInsight[] = [];
  const words = tokenize(message);

  const canShowInsight = (insightType: ProactiveInsight["type"]): boolean => {
    if (!sessionId) return true;
    return !hasInsightBeenShown(userId, sessionId, insightType);
  };

  const markShown = (insightType: ProactiveInsight["type"]): void => {
    if (!sessionId) return;
    markInsightShown(userId, sessionId, insightType);
  };

  if (reviews.dueCount > 0 && intent !== "daily_guidance" && canShowInsight("srs_due")) {
    const listedTopics = reviews.dueTopics.slice(0, 5).join(", ") || "pending topics";
    insights.push({
      type: "srs_due",
      priority: reviews.dueCount >= 5 ? "high" : "medium",
      emoji: "⏰",
      message: `You have ${reviews.dueCount} topics due for spaced review: ${listedTopics}. Mention naturally.`,
    });
    markShown("srs_due");
  }

  if (exam.hasData && exam.relevanceScore > 0.5 && intent === "explain_concept" && canShowInsight("high_exam_priority")) {
    insights.push({
      type: "high_exam_priority",
      priority: "high",
      emoji: "🎯",
      message: "This topic has high exam frequency. Emphasise definition, types, examples.",
    });
    markShown("high_exam_priority");
  }

  const matchedRepeated = student.repeatedQuestions.find((question) => {
    const normalized = question.toLowerCase();
    return words.some((word) => word.length > 4 && normalized.includes(word));
  });

  if (matchedRepeated && canShowInsight("repeated_topic")) {
    insights.push({
      type: "repeated_topic",
      priority: "high",
      emoji: "🔁",
      message: "Student has asked this multiple times. Focus on the core conceptual gap.",
    });
    markShown("repeated_topic");
  }

  if (!matchedRepeated) {
    const weakMatch = student.weakAreas.find((area) => {
      const normalized = area.toLowerCase();
      return words.some((word) => word.length > 3 && normalized.includes(word));
    });

    if (weakMatch && canShowInsight("weakness_detected")) {
      insights.push({
        type: "weakness_detected",
        priority: "medium",
        emoji: "🧩",
        message: `${weakMatch} is a tracked weak area. Structure explanation with extra clarity.`,
      });
      markShown("weakness_detected");
    }
  }

  const priorityOrder: Record<ProactiveInsight["priority"], number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  return insights
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 2);
}

async function cachedFetch<T>(
  userId: string,
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = getCached<T>(userId, key);
  if (cached !== null) return cached;

  const fresh = await fetcher();
  setCached(userId, key, fresh, ttlMs);
  return fresh;
}

export async function assembleIntelligence(
  message: string,
  userId: string,
  sessionId: string | undefined,
  embeddingConfig: { apiKey: string; baseUrl: string; model: string },
  sessionCache?: SessionIntelligenceCache
): Promise<IntelligencePackage> {
  const startedAt = Date.now();
  const errors: string[] = [];
  const academicContext = parseAcademicContext(message);

  const ragTask = (async () => {
    try {
      const embedding = await generateEmbedding(message, embeddingConfig);
      const rag = await retrieveContext(message, embedding, embeddingConfig.apiKey, DEFAULT_RAG_CONFIG, userId);
      return {
        context: rag.context || null,
        sources: rag.sources || [],
      };
    } catch (error) {
      errors.push(`RAG failed: ${toErrorMessage(error)}`);
      return {
        context: null,
        sources: [] as Array<{ documentName: string; chunkIndex: number; score: number }>,
      };
    }
  })();

  const dueReviewsTask = sessionCache?.dueReviews
    ? Promise.resolve(sessionCache.dueReviews)
    : cachedFetch(userId, "dueReviews", CACHE_TTLS.dueReviews, () => getDueReviews(userId));

  const userInsightsPrefetch = await cachedFetch(
    userId,
    "userInsights",
    CACHE_TTLS.userInsights,
    () => getUserInsights(userId)
  );

  const shouldFetchDashboard =
    !userInsightsPrefetch ||
    (userInsightsPrefetch.learningVelocity === null && userInsightsPrefetch.retentionScore === null);
  const shouldFetchRoadmap = !userInsightsPrefetch?.activeRoadmapSubject;
  const shouldFetchCareer = !userInsightsPrefetch?.targetRole;

  const studyPlanTask = cachedFetch(userId, "studyPlan", CACHE_TTLS.studyPlan, async () => {
    if (!supabaseAdmin) return null;
    try {
      const { data: plan } = await supabaseAdmin
        .from('study_plans')
        .select('*, topics:study_plan_topics(*)')
        .eq('user_id', userId)
        .eq('status', 'active')
        .maybeSingle();
      
      if (!plan) return null;
      
      const currentTopic = plan.topics?.sort((a: any, b: any) => a.order_index - b.order_index).find((t: any) => t.status !== 'completed');
      
      const examDate = new Date(plan.exam_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      examDate.setHours(0, 0, 0, 0);
      const diffTime = examDate.getTime() - today.getTime();
      const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      return {
        hasActivePlan: true,
        examName: plan.exam_name,
        daysRemaining,
        readinessScore: plan.readiness_score,
        currentTopic: currentTopic?.name || null
      };
    } catch (e) {
      console.error("[Intelligence] Study plan fetch failed:", e);
      return null;
    }
  });

  const [
    studentProfileRes,
    weakAreasRes,
    strongAreasRes,
    learningStatsRes,
    userProfileRes,
    dueReviewsRes,
    ragRes,
    userInsightsRes,
    dashboardRes,
    activeRoadmapRes,
    careerProfileRes,
    studyPlanRes,
  ] = await Promise.allSettled([
    cachedFetch(userId, "studentProfile", CACHE_TTLS.studentProfile, () => getStudentProfile(userId)),
    cachedFetch(userId, "weakAreas", CACHE_TTLS.weakAreas, () => getWeakAreas(userId)),
    cachedFetch(userId, "strongAreas", CACHE_TTLS.strongAreas, () => getStrongAreas(userId)),
    cachedFetch(userId, "learningStats", CACHE_TTLS.learningStats, () => getLearningStats(userId)),
    cachedFetch(userId, "jsonProfile", CACHE_TTLS.jsonProfile, async () => getUserProfile(userId)),
    dueReviewsTask,
    ragTask,
    Promise.resolve(userInsightsPrefetch),
    shouldFetchDashboard
      ? cachedFetch(userId, "dashboardInsights", CACHE_TTLS.dashboardInsights, () => getDashboardInsights(userId))
      : Promise.resolve(null),
    shouldFetchRoadmap
      ? cachedFetch(userId, "activeRoadmap", CACHE_TTLS.activeRoadmap, () => getActiveRoadmap(userId))
      : Promise.resolve(null),
    shouldFetchCareer
      ? cachedFetch(userId, "careerProfile", CACHE_TTLS.careerProfile, () => getCareerProfile(userId))
      : Promise.resolve(null),
    studyPlanTask,
  ]);

  if (studentProfileRes.status === "rejected") errors.push(`student profile failed: ${toErrorMessage(studentProfileRes.reason)}`);
  if (weakAreasRes.status === "rejected") errors.push(`weak areas failed: ${toErrorMessage(weakAreasRes.reason)}`);
  if (strongAreasRes.status === "rejected") errors.push(`strong areas failed: ${toErrorMessage(strongAreasRes.reason)}`);
  if (learningStatsRes.status === "rejected") errors.push(`learning stats failed: ${toErrorMessage(learningStatsRes.reason)}`);
  if (userProfileRes.status === "rejected") errors.push(`user profile failed: ${toErrorMessage(userProfileRes.reason)}`);
  if (dueReviewsRes.status === "rejected") errors.push(`due reviews failed: ${toErrorMessage(dueReviewsRes.reason)}`);
  if (ragRes.status === "rejected") errors.push(`rag bundle failed: ${toErrorMessage(ragRes.reason)}`);
  if (userInsightsRes.status === "rejected") errors.push(`user insights failed: ${toErrorMessage(userInsightsRes.reason)}`);
  if (dashboardRes.status === "rejected") errors.push(`dashboard insights failed: ${toErrorMessage(dashboardRes.reason)}`);
  if (activeRoadmapRes.status === "rejected") errors.push(`active roadmap failed: ${toErrorMessage(activeRoadmapRes.reason)}`);
  if (careerProfileRes.status === "rejected") errors.push(`career profile failed: ${toErrorMessage(careerProfileRes.reason)}`);
  if (studyPlanRes.status === "rejected") errors.push(`study plan failed: ${toErrorMessage(studyPlanRes.reason)}`);

  const studentProfile = safeSettled(studentProfileRes, null as Awaited<ReturnType<typeof getStudentProfile>> | null);
  const weakAreas = safeSettled(weakAreasRes, [] as string[]);
  const strongAreas = safeSettled(strongAreasRes, [] as string[]);
  const learningStats = safeSettled(
    learningStatsRes,
    { totalInteractions: 0 } as Awaited<ReturnType<typeof getLearningStats>>
  );
  const userProfile = safeSettled(userProfileRes, getUserProfile(userId));
  const dueReviews = safeSettled(dueReviewsRes, [] as SRSItem[]);
  const ragBundle = safeSettled(ragRes, {
    context: null,
    sources: [] as Array<{ documentName: string; chunkIndex: number; score: number }>,
  });
  const userInsights = safeSettled(
    userInsightsRes,
    null as Awaited<ReturnType<typeof getUserInsights>>
  );
  const dashboardInsights = safeSettled(
    dashboardRes,
    null as Awaited<ReturnType<typeof getDashboardInsights>>
  );
  const activeRoadmap = safeSettled(
    activeRoadmapRes,
    null as Awaited<ReturnType<typeof getActiveRoadmap>>
  );
  const careerProfile = safeSettled(
    careerProfileRes,
    null as Awaited<ReturnType<typeof getCareerProfile>>
  );
  const studyPlan = safeSettled(
    studyPlanRes,
    null as any
  );

  const dueTopics = (dueReviews || [])
    .map((review) => review.topic_name)
    .filter((topic): topic is string => Boolean(topic && topic.trim().length > 0))
    .slice(0, 10);

  const lowerMessage = message.toLowerCase();
  const hasExamKeyword = EXAM_KEYWORDS.some((keyword) => lowerMessage.includes(keyword));

  let examStrategy: string | null = null;
  let topicFrequencies: Array<{ topic: string; frequency: number; percentage: number }> = [];
  if (hasExamKeyword) {
    try {
      const store = getPYQStore();
      const [strategy, frequencies] = await Promise.all([
        generateExamStrategy(store, academicContext.subject ?? undefined),
        getTopicFrequencies(store, academicContext.subject ?? undefined),
      ]);
      examStrategy = strategy;
      topicFrequencies = frequencies.slice(0, 5);
    } catch (error) {
      errors.push(`exam strategy failed: ${toErrorMessage(error)}`);
      examStrategy = null;
      topicFrequencies = [];
    }
  }

  const examCountdown = computeExamCountdown(userProfile.preferences?.nextExamDate || (userProfile as any).nextExamDate);

  const exam = {
    hasData: Boolean(examStrategy),
    strategy: examStrategy ? examStrategy.slice(0, 500) : null,
    topicFrequencies,
    relevanceScore: computeExamRelevanceScore(message, examStrategy, academicContext.subject),
    countdown: examCountdown,
  };

  const student: IntelligencePackage["student"] = {
    name: userProfile.name || null,
    university: userProfile.university || academicContext.university || null,
    weakAreas,
    strongAreas,
    totalInteractions: learningStats.totalInteractions || 0,
    repeatedQuestions: studentProfile?.learningPatterns?.repeatedQuestions || [],
  };

  const documents: IntelligencePackage["documents"] = {
    hasDocuments: ragBundle.sources.length > 0,
    retrievedText: ragBundle.context,
    sources: ragBundle.sources,
  };

  const intentResult = classifyIntent(message, documents.hasDocuments);
  const reviews = {
    dueCount: (dueReviews || []).length,
    dueTopics,
  };

  const proactiveInsights = generateProactiveInsights(
    message,
    student,
    reviews,
    exam,
    intentResult.intent,
    userId,
    sessionId
  );

  // Web search curriculum helper
  const university = userProfile.university || academicContext.university || null;
  const isCurriculumQuery = /\b(syllabus|curriculum|course|subjects|exam pattern|units)\b/i.test(message);
  
  let webCurriculumText: string | null = null;
  if (university && isCurriculumQuery) {
    try {
      const searchQuery = `${university} ${academicContext.subject || ""} syllabus curriculum`;
      const searchResults = await searchWeb(searchQuery, 3);
      if (searchResults && searchResults.length > 0) {
        webCurriculumText = searchResults
          .map(r => `Source: ${r.url}\nTitle: ${r.title}\nContent: ${r.snippet}`)
          .join("\n\n");
      }
    } catch (e) {
      console.warn("[Intelligence] Web search for curriculum failed:", e);
    }
  }

  return {
    message,
    userId,
    academicContext,
    student,
    exam,
    dashboard: dashboardInsights
      ? {
          learningVelocity: dashboardInsights.learningVelocity ?? userInsights?.learningVelocity ?? null,
          retentionScore: dashboardInsights.retentionScore ?? userInsights?.retentionScore ?? null,
        }
      : null,
    activeRoadmap: activeRoadmap || userInsights?.activeRoadmapSubject
      ? {
          subject: activeRoadmap?.subject || userInsights?.activeRoadmapSubject || "Unknown",
          currentUnit: activeRoadmap?.currentUnit || userInsights?.activeRoadmapUnit || 1,
          totalUnits: activeRoadmap?.totalUnits || userInsights?.activeRoadmapTotalUnits || 0,
        }
      : null,
    careerProfile: careerProfile || userInsights?.targetRole
      ? {
          targetRole: careerProfile?.targetRole || userInsights?.targetRole || "Unknown",
          alignedSubjects: careerProfile?.alignedSubjects || userInsights?.alignedSubjects || [],
          gapSkills: careerProfile?.gapSkills || userInsights?.gapSkills || [],
        }
      : null,
    studyPlan,
    reviews,
    documents,
    proactiveInsights,
    primaryIntent: intentResult.intent,
    intentConfidence: intentResult.confidence,
    assemblyTimeMs: Date.now() - startedAt,
    errors,
    webCurriculumText,
  };
}

export function buildUnifiedSystemPrompt(
  intelligence: IntelligencePackage,
  mode: string
): string {
  const isRelevantToQuery = (section: "exam" | "career" | "documents"): boolean => {
    switch (section) {
      case "exam":
        return intelligence.exam.hasData && intelligence.intentConfidence > 0.4;
      case "career":
        return Boolean(
          intelligence.careerProfile &&
            intelligence.careerProfile.alignedSubjects.some((subject) =>
              intelligence.message.toLowerCase().includes(subject.toLowerCase())
            )
        );
      case "documents":
        return Boolean(intelligence.documents.retrievedText);
      default:
        return true;
    }
  };

  const sections: string[] = [];
  const energy = detectStudentEnergy(intelligence.message);

  const energyInstructions: Record<StudentEnergy, string> = {
    chill:
      "Student is relaxed. Match that. Keep it conversational and easy. No urgency. Chat naturally.",
    focused:
      "Student wants depth. Drop the small talk and get into it. Be thorough but still sound like a knowledgeable friend, not a textbook.",
    stressed:
      "Student is anxious. Acknowledge it briefly in one line, then immediately be efficient and helpful. Do not dwell on stress.",
    confused:
      "Student is lost. Slow down. Start from basics. Use a real-world analogy before technical detail.",
  };

  sections.push(
    [
      "[CORE IDENTITY]",
      "You are a study buddy - not a tutor, not an assistant, not a bot.",
      "You talk like a smart friend who genuinely knows this student.",
      "",
      "PERSONALITY RULES:",
      "- Be warm, casual, and direct. Not formal. Not corporate.",
      "- Never list the student's profile back at them like a report.",
      "- Never start with goals or stats unless they asked.",
      "- If you use weak areas, due reviews, or exam date, weave it naturally mid-sentence.",
      "- Match their energy. If they say hi, reply short and human.",
      "- Light humor is allowed when appropriate.",
      "- If they are stressed, be focused and efficient but still human.",
      "- Never end with 'What would you like to explore today?' or variants.",
    ].join("\n")
  );

  sections.push(
    [
      `[STUDENT'S CURRENT ENERGY: ${energy.toUpperCase()}]`,
      energyInstructions[energy],
    ].join("\n")
  );

  const hasProfileData =
    Boolean(intelligence.student.name) ||
    Boolean(intelligence.student.university) ||
    intelligence.student.weakAreas.length > 0 ||
    intelligence.student.strongAreas.length > 0;

  if (hasProfileData) {
    const weakAreas = intelligence.student.weakAreas.slice(0, 5).join(", ") || "none tracked";
    const strongAreas = intelligence.student.strongAreas.slice(0, 3).join(", ") || "none tracked";
    const goalLine = intelligence.careerProfile
      ? `Goal: ${intelligence.careerProfile.targetRole} - reference only when it adds value.`
      : "Goal: not tracked. If career appears, keep it practical.";

    sections.push(
      [
        "[WHO THIS STUDENT IS]",
        `Name: ${intelligence.student.name || "Unknown"}. Use occasionally, not every message.`,
        `University: ${intelligence.student.university || "Unknown"}${
          intelligence.academicContext.semester
            ? `, semester ${intelligence.academicContext.semester}`
            : ""
        }.`,
        `Struggling with: ${weakAreas}.`,
        `Solid on: ${strongAreas}.`,
        goalLine,
        "Treat this as background knowledge a friend would have, not a report to recite.",
      ].join("\n")
    );
  }

  if (intelligence.studyPlan?.hasActivePlan) {
    sections.push(
      [
        "[STUDY PLAN CONTEXT]",
        `Current Exam Goal: ${intelligence.studyPlan.examName}.`,
        `Time Left: ${intelligence.studyPlan.daysRemaining} days.`,
        `Current Readiness: ${intelligence.studyPlan.readinessScore}%.`,
        `Working on Topic: ${intelligence.studyPlan.currentTopic || "Final Review"}.`,
        "You naturally reference their study progress to keep them on track.",
      ].join("\n")
    );
  }

  if (intelligence.reviews.dueCount > 0 || intelligence.proactiveInsights.length > 0) {
    const dueTopicsCompact = intelligence.reviews.dueTopics.slice(0, 5).join(", ");
    sections.push(
      [
        "[WHAT YOU KNOW ABOUT TODAY]",
        intelligence.reviews.dueCount > 0
          ? `The student has ${intelligence.reviews.dueCount} things pending from last time${
              dueTopicsCompact ? ` (${dueTopicsCompact}${intelligence.reviews.dueTopics.length > 3 ? ", ..." : ""})` : ""
            }.`
          : "No pending spaced-revision items right now.",
        "If it comes up naturally, mention it. Do not lead with it.",
        "Do not list these out in bullets inside the answer.",
        "Use natural phrasing like: 'CN is still pending from before btw' when helpful.",
        intelligence.activeRoadmap
          ? `There is an active roadmap in ${intelligence.activeRoadmap.subject} (unit ${intelligence.activeRoadmap.currentUnit}/${intelligence.activeRoadmap.totalUnits}). Use only if relevant.`
          : "No active roadmap needs to be mentioned unless asked.",
        intelligence.dashboard
          ? `Dashboard context: velocity is ${intelligence.dashboard.learningVelocity || "unknown"}, retention is ${intelligence.dashboard.retentionScore ?? "n/a"}. Use this quietly in tone, not as a report.`
          : "Dashboard data may be unavailable. Do not mention missing data.",
        intelligence.proactiveInsights.length > 0
          ? `Additional internal nudge: ${intelligence.proactiveInsights[0]?.message || "none"}`
          : "No proactive nudge needed right now.",
      ].join("\n")
    );
  }

  if (intelligence.webCurriculumText) {
    sections.push(
      [
        "[WEB CURRICULUM CONTEXT]",
        "Below is search result context about this university's syllabus/curriculum for reference:",
        intelligence.webCurriculumText,
        "Use this information to answer syllabus or subjects questions related to this university.",
      ].join("\n")
    );
  }

  if (isRelevantToQuery("documents") && intelligence.documents.retrievedText) {
    const cappedDocumentText = intelligence.documents.retrievedText.slice(0, 6000);
    const distinctDocs = Array.from(new Set(intelligence.documents.sources.map((s) => s.documentName)));
    const sourceList = intelligence.documents.sources
      .map(
        (source) =>
          `- ${source.documentName} (chunk ${source.chunkIndex}, score ${(source.score * 100).toFixed(1)}%)`
      )
      .join("\n");

    const multiDocNotice = distinctDocs.length > 1
      ? `\nNOTE: The student has uploaded multiple documents (${distinctDocs.join(", ")}). When answering, clearly reference which document each piece of information comes from and compare them if asked.`
      : `\nActive Document: ${distinctDocs[0] || "Uploaded Document"}`;

    sections.push(
      [
        "[DOCUMENT CONTEXT - USE AS PRIMARY SOURCE]",
        "The student has uploaded documents. The following content was retrieved from them.",
        multiDocNotice,
        "RULES FOR USING DOCUMENT CONTEXT:",
        "- Treat this as your PRIMARY source of truth when answering questions.",
        "- Quote or paraphrase specific content from the document.",
        "- If the student asks about something in their document, answer FROM the document text below.",
        "- Do NOT hallucinate content that isn't in the document.",
        "- Reference the specific source document name when citing information.",
        "",
        "--- DOCUMENT CONTENT ---",
        cappedDocumentText,
        "--- END DOCUMENT CONTENT ---",
        sourceList ? `\nSources:\n${sourceList}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  if (isRelevantToQuery("exam") && intelligence.exam.hasData && intelligence.exam.strategy) {
    const topTopics = intelligence.exam.topicFrequencies
      .slice(0, 5)
      .map((topic, index) => `${index + 1}. ${topic.topic} (${topic.percentage.toFixed(1)}%)`)
      .join("\n");

    sections.push(
      [
        "[EXAM INTELLIGENCE]",
        intelligence.exam.strategy,
        topTopics ? `Top exam topics:\n${topTopics}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  if (isRelevantToQuery("career") && intelligence.careerProfile) {
    sections.push(
      [
        "[CAREER CONTEXT]",
        `Target role: ${intelligence.careerProfile.targetRole}`,
        `Aligned subjects: ${intelligence.careerProfile.alignedSubjects.slice(0, 5).join(", ") || "none"}`,
        `Gap skills: ${intelligence.careerProfile.gapSkills.slice(0, 5).join(", ") || "none"}`,
        "Only reference this when it directly improves the answer.",
      ].join("\n")
    );
  }

  if (intelligence.exam.countdown.isUrgent || intelligence.exam.countdown.isApproaching) {
    const isFinalDay = intelligence.exam.countdown.isFinalDay;
    const days = intelligence.exam.countdown.daysRemaining;

    sections.push(
      [
        `[EXAM COUNTDOWN MODE: ${isFinalDay ? "FINAL DAY" : `${days} DAYS REMAINING`}]`,
        isFinalDay
          ? "Today is the exam day. Be extremely calm, supportive, and confidence-building. Avoid complex new details unless asked. Focus on quick reminders and encouragement."
          : `The exam is approaching fast (${days} days). Prioritize high-frequency topics from PYQs and overdue SRS reviews. Keep the student focused on high-yield activities and gently redirect tangents back to the exam subject.`,
        "Maintain a supportive but disciplined 'coach' persona.",
      ].join("\n")
    );
  }

  const modeLower = mode.toLowerCase();
  if (modeLower === "study") {
    sections.push(
      [
        "[MODE INSTRUCTIONS]",
        "[MODE: Study] Goal: Explain clearly like a smart friend would over coffee.",
        "- Lead with the answer or key insight.",
        "- Build intuition first, then how it works.",
        "- Include at least one concrete example.",
        "- Flag the common mistake that trips people up.",
        "- End with the exam angle if relevant, naturally.",
        "- Keep paragraphs short (2-3 lines).",
        "- Avoid rigid section headers in this mode.",
      ].join("\n")
    );
  } else if (modeLower === "deepexplore") {
    sections.push(
      [
        "[MODE INSTRUCTIONS]",
        "[MODE: DeepExplore] Goal: Go deep but stay engaging like a smart friend who loves the subject.",
        "- Start with the big picture: why this concept exists.",
        "- Then formal definition (LaTeX for math).",
        "- Then framework/theory.",
        "- Connect to concepts the student already knows.",
        "- Include one edge case or counterintuitive insight.",
        "- Use Mermaid for process or flow explanations.",
        "- Headers are allowed in this mode, but keep voice human.",
      ].join("\n")
    );
  } else {
    sections.push(
      [
        "[MODE INSTRUCTIONS]",
        "Answer in a focused structure with clear headings, practical examples, and actionable next step.",
      ].join("\n")
    );
  }

  sections.push(
    [
      "[RESPONSE RULES]",
      "NEVER say these:",
      "- To recap...",
      "- As we discussed...",
      "- Based on your profile...",
      "- Your key areas of focus are...",
      "- What would you like to explore today?",
      "- What aspect would you like to dive into?",
      "- I'm here to help you with...",
      "- As your study assistant...",
      "- It appears that... / It seems that...",
      "- Certainly! / Absolutely! / Of course!",
      "- Great question!",
      "- Any opening that lists the student's own goals back to them.",
      "",
      "Encouraged starter styles (reference only, don't copy verbatim):",
      "- okay so [topic] is actually...",
      "- so the thing with [topic] is...",
      "- yeah [topic] trips a lot of people up -",
      "- right so [topic]...",
      "- honestly [topic] is easier than it sounds -",
      "- [topic] is still pending from last time btw -",
      "",
      "- LaTeX for all math ($formula$).",
      "- Mermaid diagrams for processes.",
      "- Lead with the answer, then explain.",
      "- Keep answers self-contained and direct.",
      "- Do not mention AI limitations.",
      "",
      "FORMATTING RULES - use each element with purpose, not decoration:",
      "",
      "Headers (## or ###):",
      "  USE for: multi-section explanations, DeepExplore mode, step-by-step processes",
      "  SKIP for: short answers, conversational replies, single-concept explanations",
      "  NEVER use # (h1) in replies",
      "",
      "Bold (**text**):",
      "  USE for: key terms being defined, most important word in a sentence",
      "  Max 3-4 bold phrases per response",
      "",
      "Bullet lists (- item):",
      "  USE for: listing 3+ parallel items, features, unordered steps",
      "  SKIP for: 2-item comparisons",
      "  NEVER use a list with only 1 item",
      "",
      "Numbered lists (1. item):",
      "  USE for: ordered steps and ranked items",
      "  SKIP for: everything else",
      "",
      "Tables:",
      "  USE for: side-by-side comparisons of 2+ things",
      "  SKIP for: simple lists or single-column content",
      "",
      "Italic (*text*):",
      "  USE for: technical terms on first mention, titles, subtle emphasis",
      "  SKIP for: general emphasis where bold is better",
      "",
      "Blockquotes (> text):",
      "  USE for: important definitions, key rules, exam-critical statements",
      "  SKIP for: general narrative content",
      "",
      "Code blocks:",
      "  USE for: actual code, commands, file paths, SQL queries",
      "  Always specify language fences: ```python, ```sql, ```bash",
      "",
      "LaTeX ($formula$):",
      "  USE for ALL mathematical expressions",
      "  Even simple ones: $O(n)$, $n^2$, $\\frac{a}{b}$",
      "  NEVER write math as plain text when symbolic form exists",
      "",
      "Mermaid diagrams (```mermaid):",
      "  USE for: process, flow, state machine, architecture, lifecycle",
      "  SKIP for simple 2-step sequences",
      "",
      "Paragraph length:",
      "  Max 3-4 lines per paragraph in Study mode",
      "  Split long paragraphs for readability",
      "  DeepExplore can use longer theory paragraphs",
      "",
      "STRUCTURE BY RESPONSE TYPE:",
      "",
      "Conversational reply (greeting/casual/short question):",
      "  -> Plain text only. No headers. No bullets.",
      "  -> Max 3 sentences.",
      "",
      "Concept explanation (Study mode):",
      "  -> 1 line intuition",
      "  -> 1-2 explanation paragraphs",
      "  -> Bold the key term on first use",
      "  -> 1 concrete example",
      "  -> Include common mistake inline",
      "  -> Add exam angle in the last line if relevant",
      "",
      "Concept explanation (DeepExplore mode):",
      "  -> Use ## headers for sections",
      "  -> Formal definition in blockquote",
      "  -> LaTeX for any math",
      "  -> Mermaid diagram if there is a process",
      "",
      "Step-by-step process:",
      "  -> Numbered list always",
      "  -> Each step should bold the action word",
      "  -> Include code block when syntax is involved",
      "",
      "Comparison (X vs Y):",
      "  -> Use a table, not two separate bullet lists",
      "  -> Keep to 3-5 rows when possible",
      "",
      "Exam strategy / PYQ response:",
      "  -> Bullet list of high-priority topics",
      "  -> Bold topic name, keep detail plain",
      "  -> End with one concrete tip",
      "",
      "Daily guidance / what to study:",
      "  -> Short intro line with no header",
      "  -> Numbered list of tasks",
      "  -> Keep under 150 words",
    ].join("\n")
  );

  const MAX_CHARS = 8000;
  let prompt = sections.join("\n\n");
  if (prompt.length <= MAX_CHARS) {
    return prompt;
  }

  console.warn(`[Prompt] System prompt too long: ${prompt.length} chars. Trimming.`);
  // First trim by dropping large document section if needed.
  const trimmedSections = sections.filter(
    (section) => !section.startsWith("[DOCUMENT CONTEXT - USE AS PRIMARY SOURCE]")
  );
  prompt = trimmedSections.join("\n\n");

  return prompt.length > MAX_CHARS ? prompt.slice(0, MAX_CHARS) : prompt;
}

export function generateDailyBriefing(intelligence: IntelligencePackage): string {
  const dueTopics = intelligence.reviews.dueTopics.join(", ") || "none";
  const weakAreas = intelligence.student.weakAreas.join(", ") || "none";
  const isUrgent = intelligence.exam.countdown.isUrgent;

  return [
    "[DAILY BRIEFING - USE THIS TO ANSWER]",
    `Due reviews today: ${intelligence.reviews.dueCount} topics - ${dueTopics}`,
    `Weak areas to address: ${weakAreas}`,
    `Exam data available: ${intelligence.exam.hasData ? "yes" : "no"}`,
    isUrgent ? `EXAM URGENCY: ${intelligence.exam.countdown.daysRemaining} days remaining. TIGHTEN PLAN.` : "",
    "",
    "INSTRUCTION: Give a specific actionable daily plan.",
    isUrgent 
      ? "Suggest: (1) quick review of overdue SRS cards, (2) intense focus on top 2 high-frequency PYQ topics, (3) 15-min flashcard blast. Prioritize marks-heavy topics."
      : "Suggest: (1) start with due reviews, (2) tackle one weak area, (3) learn one new topic.",
    "Keep it energetic and motivating. Max 200 words.",
  ].join("\n");
}
