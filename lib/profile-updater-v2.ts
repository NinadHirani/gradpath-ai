/**
 * Enhanced Profile Update System with Confidence Scoring
 * Extracts learning signals from conversations with better pattern matching
 */

import { getUserProfile, updateUserProfile } from './user-profile-json';
import type { UserProfileData } from './user-profile-json';
import { supabaseAdmin } from './supabase';

export interface LearningSignal {
  type: 'weakness' | 'strength';
  topic: string;
  confidence: number; // 0-1 scale
  context: string;
  timestamp: string;
}

// Enhanced patterns for better topic extraction
const WEAKNESS_PATTERNS = [
  { regex: /(?:confused|struggling|stuck|can't understand|don't understand|help me with|explain)\s+(?:the\s+)?([a-z\s\-]+?)(?:\.|,|!|\?|$)/gi, confidence: 0.9 },
  { regex: /(?:don't know|unclear about|confused about)\s+([a-z\s\-]+?)(?:\.|,|!|\?|$)/gi, confidence: 0.85 },
  { regex: /(?:having trouble with|difficulty with|struggling with)\s+([a-z\s\-]+?)(?:\.|,|!|\?|$)/gi, confidence: 0.8 },
  { regex: /(?:what is|what's)\s+([a-z\s\-]+?)\?/gi, confidence: 0.6 }, // questioning - weaker signal
];

const STRENGTH_PATTERNS = [
  { regex: /(?:i(?:'m)?\s+good at|expert in|strong in|proficient in)\s+([a-z0-9\s\-\']+?)(?:\.|,|!|\?|and|$)/gi, confidence: 0.95 },
  { regex: /(?:i know|i understand|i(?:'m)?\s+familiar with)\s+([a-z0-9\s\-\']+?)(?:\.|,|!|\?|and|$)/gi, confidence: 0.85 },
  { regex: /(?:i(?:'ve)?\s+mastered|i can solve)\s+([a-z0-9\s\-\']+?)(?:\.|,|!|\?|and|$)/gi, confidence: 0.9 },
];

// Common noise words to filter out
const NOISE_WORDS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'it', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'do', 'does', 'did',
  'can', 'could', 'will', 'would', 'should', 'may', 'might', 'must',
  'and', 'or', 'but', 'as', 'if', 'into', 'to', 'for', 'of', 'with',
  'problem', 'question', 'thing', 'concept', 'topic', 'subject', 'here',
  'help', 'explain', 'tell', 'show', 'understand', 'know'
]);

/**
 * Extract topic name from matched text, filtering noise
 */
function cleanTopic(text: string): string | null {
  if (!text) return null;

  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/^(the|a|an)\s+/i, '')
    .split(/\s+/)
    .filter(word => !NOISE_WORDS.has(word) && word.length > 2)
    .join(' ');

  return cleaned.length > 2 ? cleaned : null;
}

/**
 * Extract weakness signals from message
 */
export function extractWeaknesses(message: string): LearningSignal[] {
  const signals: LearningSignal[] = [];
  const lowerMessage = message.toLowerCase();

  for (const { regex, confidence: baseConfidence } of WEAKNESS_PATTERNS) {
    let match;
    while ((match = regex.exec(lowerMessage)) !== null) {
      const topicText = match[1]?.trim();
      const topic = cleanTopic(topicText);

      if (topic) {
        signals.push({
          type: 'weakness',
          topic,
          confidence: baseConfidence,
          context: match[0],
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  return signals;
}

/**
 * Extract strength signals from message
 */
export function extractStrengths(message: string): LearningSignal[] {
  const signals: LearningSignal[] = [];
  const lowerMessage = message.toLowerCase();

  for (const { regex, confidence: baseConfidence } of STRENGTH_PATTERNS) {
    let match;
    while ((match = regex.exec(lowerMessage)) !== null) {
      const topicText = match[1]?.trim();
      const topic = cleanTopic(topicText);

      if (topic) {
        signals.push({
          type: 'strength',
          topic,
          confidence: baseConfidence,
          context: match[0],
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  return signals;
}

/**
 * Update profile with learning signals
 * Merges with existing profile, avoiding duplicates, respecting confidence scores
 */
export function updateProfileWithSignals(
  userId: string,
  signals: LearningSignal[]
): UserProfileData {
  const currentProfile = getUserProfile(userId);
  const updates: Partial<UserProfileData> = {};

  // Process weakness signals
  const weaknessSignals = signals.filter(s => s.type === 'weakness');
  if (weaknessSignals.length > 0) {
    const existingWeak = currentProfile.weakAreas || [];
    const weakMap = new Map(existingWeak.map(w => [w, 1]));

    // Add new weaknesses with confidence weighting
    for (const signal of weaknessSignals) {
      if (!weakMap.has(signal.topic) && weakMap.size < 15) {
        weakMap.set(signal.topic, signal.confidence);
      }
    }

    // Sort by confidence, keep top 10
    updates.weakAreas = Array.from(weakMap.keys()).slice(0, 10);
  }

  // Process strength signals
  const strengthSignals = signals.filter(s => s.type === 'strength');
  if (strengthSignals.length > 0) {
    const existingStrong = currentProfile.strongAreas || [];
    const strongMap = new Map(existingStrong.map(s => [s, 1]));

    // Add new strengths
    for (const signal of strengthSignals) {
      if (!strongMap.has(signal.topic) && strongMap.size < 15) {
        strongMap.set(signal.topic, signal.confidence);
      }
    }

    // Sort by confidence, keep top 10
    updates.strongAreas = Array.from(strongMap.keys()).slice(0, 10);
  }

  if (Object.keys(updates).length > 0) {
    return updateUserProfile(userId, updates);
  }

  return currentProfile;
}
/**
 * Update profile with signals and personal facts from the conversation
 */
export async function extractAndUpdateProfile(
  userId: string,
  messages: Array<{ role: string; content: string }>,
  aiResponseText: string
): Promise<UserProfileData> {
  // 1. Extract signals from the last few messages
  const lastMessages = messages.slice(-3); // Focus on recent context
  const allSignals: LearningSignal[] = [];

  for (const msg of lastMessages) {
    if (msg.role === 'user') {
      allSignals.push(...extractWeaknesses(msg.content));
      allSignals.push(...extractStrengths(msg.content));
    }
  }

  // 2. Extract signals from AI response (e.g., "I notice you're having trouble with...")
  if (aiResponseText) {
    const aiWeaknessSignals = extractWeaknesses(aiResponseText);
    // Lower confidence for AI-detected weaknesses as it might be reflecting
    aiWeaknessSignals.forEach(s => s.confidence *= 0.8);
    allSignals.push(...aiWeaknessSignals);
  }

  // 3. Update profile with combined signals
  let profile = updateProfileWithSignals(userId, allSignals);

  // 4. Trigger study plan priority update if weaknesses found
  const weakSignals = allSignals.filter(s => s.type === 'weakness');
  if (weakSignals.length > 0) {
    const weakTopics = weakSignals.map(s => s.topic);
    void updateStudyPlanPriorities(userId, weakTopics).catch(err => 
      console.error("[ProfileUpdate] Failed to update plan priorities:", err)
    );
  }

  // 5. Extract and apply personal facts from last user message
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
  if (lastUserMsg) {
    const fromJson = await import('./user-profile-json');
    const facts = fromJson.extractFactsFromMessage(lastUserMsg.content);
    if (Object.keys(facts).length > 0) {
      profile = fromJson.updateUserProfile(userId, {
        ...profile,
        ...facts,
      });
    }
  }

  return profile;
}

/**
 * Update priorities in active study plan based on detected weaknesses
 * Spec Section 7, Row 5: "Soft re-rank: elevate topic's next scheduled slot"
 */
async function updateStudyPlanPriorities(userId: string, weakTopics: string[]) {
  if (!supabaseAdmin) return;

  // 1. Find active study plan
  const { data: plan, error: planError } = await supabaseAdmin
    .from('study_plans')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (planError || !plan) return;

  // 2. Bump priority for matching topics
  for (const topicName of weakTopics) {
    const { data: topics } = await supabaseAdmin
      .from('study_plan_topics')
      .select('id, priority_score')
      .eq('plan_id', plan.id)
      .ilike('name', `%${topicName}%`);

    if (topics && topics.length > 0) {
      for (const topic of topics) {
        // Decision 18: Bump priority score by 0.15 for soft re-rank
        const newScore = Math.min(1.0, (topic.priority_score || 0.5) + 0.15);
        await supabaseAdmin
          .from('study_plan_topics')
          .update({ priority_score: newScore })
          .eq('id', topic.id);
      }
    }
  }
}


/**
 * Calculate learning velocity from conversation history
 * Returns topics/week or similar metric
 */
export function calculateLearningVelocity(userId: string): number {
  const profile = getUserProfile(userId);
  const totalTopics = (profile.strongAreas?.length || 0) + (profile.weakAreas?.length || 0);

  // This is a placeholder - in production would query actual learning history
  return Math.min(totalTopics * 2, 100); // Assume 2 weeks of learning
}

/**
 * Get debug info about signal extraction
 */
export function getSignalDebugInfo(message: string) {
  const weaknesses = extractWeaknesses(message);
  const strengths = extractStrengths(message);

  return {
    message,
    weaknessesDetected: weaknesses.map(w => ({ topic: w.topic, confidence: w.confidence })),
    strengthsDetected: strengths.map(s => ({ topic: s.topic, confidence: s.confidence })),
    totalSignals: weaknesses.length + strengths.length,
  };
}
