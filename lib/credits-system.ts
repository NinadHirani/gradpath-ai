import { supabase, supabaseAdmin } from './supabase';

const getDbClient = () => supabaseAdmin || supabase;

export const DAILY_LIMITS = {
  chat_messages: 5,
  documents_uploaded: 2,
  roadmaps_generated: 1,
  study_plans_generated: 1,
  topic_notes_generated: 3,
};

export type CreditType = 'chat_messages' | 'documents_uploaded' | 'roadmaps_generated' | 'study_plans_generated' | 'topic_notes_generated';
type CreditUsageField = 'chat_messages_used' | 'documents_uploaded' | 'roadmaps_generated' | 'study_plans_generated_used' | 'topic_notes_generated_used';

const CREDIT_USAGE_FIELDS: Record<CreditType, CreditUsageField> = {
  chat_messages: 'chat_messages_used',
  documents_uploaded: 'documents_uploaded',
  roadmaps_generated: 'roadmaps_generated',
  study_plans_generated: 'study_plans_generated_used',
  topic_notes_generated: 'topic_notes_generated_used',
};

export interface DailyCredits {
  id: string;
  user_id: string;
  date: string;
  chat_messages_used: number;
  documents_uploaded: number;
  roadmaps_generated: number;
  study_plans_generated_used: number;
  topic_notes_generated_used: number;
  reset_at: string;
}

/**
 * Get or create today's credit usage for a user
 */
export async function getUserCredits(userId: string): Promise<DailyCredits | null> {
  const db = getDbClient();
  const today = new Date().toISOString().split('T')[0];

  const defaultCredits: DailyCredits = {
    id: `fallback-${userId}`,
    user_id: userId,
    date: today,
    chat_messages_used: 0,
    documents_uploaded: 0,
    roadmaps_generated: 0,
    study_plans_generated_used: 0,
    topic_notes_generated_used: 0,
    reset_at: new Date(Date.now() + 86400000).toISOString(),
  };

  try {
    // Try to fetch existing credits for today
    const { data, error } = await db
      .from('user_credits')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single();

    if (error && error.code === 'PGRST116') {
      // No row found, create one
      const { data: newRow, error: insertError } = await db
        .from('user_credits')
        .insert({
          user_id: userId,
          date: today,
          chat_messages_used: 0,
          documents_uploaded: 0,
          roadmaps_generated: 0,
          study_plans_generated_used: 0,
          topic_notes_generated_used: 0,
        })
        .select()
        .single();

      if (insertError) {
        console.warn('[Credits] Failed to create daily credits, using default fallback:', insertError);
        return defaultCredits;
      }
      return newRow;
    }

    if (error) {
      console.warn('[Credits] Failed to fetch credits, using default fallback:', error);
      return defaultCredits;
    }

    return data;
  } catch (error) {
    console.warn('[Credits] Unexpected error in getUserCredits, using default fallback:', error);
    return defaultCredits;
  }
}

/**
 * Check if user can perform action and return remaining credits
 */
export async function checkCredit(
  userId: string,
  creditType: CreditType
): Promise<{
  canUse: boolean;
  used: number;
  remaining: number;
  limit: number;
  reason?: string;
}> {
  const credits = await getUserCredits(userId);
  const limit = DAILY_LIMITS[creditType];

  if (!credits) {
    return {
      canUse: true,
      used: 0,
      remaining: limit,
      limit,
    };
  }

  const field = CREDIT_USAGE_FIELDS[creditType];
  const used = credits[field] || 0;
  const remaining = limit - used;

  return {
    canUse: remaining > 0,
    used,
    remaining: Math.max(0, remaining),
    limit,
    reason:
      remaining <= 0
        ? `Daily limit of ${limit} reached. Upgrade to Premium for unlimited access.`
        : undefined,
  };
}

/**
 * Deduct 1 credit (call after successful feature use)
 */
export async function deductCredit(
  userId: string,
  creditType: CreditType
): Promise<boolean> {
  try {
    const db = getDbClient();
    const credits = await getUserCredits(userId);
    if (!credits) return false;

    const today = new Date().toISOString().split('T')[0];
    const field = CREDIT_USAGE_FIELDS[creditType];

    const { error } = await db
      .from('user_credits')
      .update({ [field]: (credits[field] || 0) + 1 })
      .eq('user_id', userId)
      .eq('date', today);

    if (error) {
      console.error('[Credits] Failed to deduct credit:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Credits] Unexpected error in deductCredit:', error);
    return false;
  }
}

/**
 * Refund a credit (if request failed)
 */
export async function refundCredit(
  userId: string,
  creditType: CreditType
): Promise<boolean> {
  try {
    const db = getDbClient();
    const credits = await getUserCredits(userId);
    if (!credits) return false;

    const today = new Date().toISOString().split('T')[0];
    const field = CREDIT_USAGE_FIELDS[creditType];
    const currentUsed = credits[field] || 0;

    const { error } = await db
      .from('user_credits')
      .update({ [field]: Math.max(0, currentUsed - 1) })
      .eq('user_id', userId)
      .eq('date', today);

    if (error) {
      console.error('[Credits] Failed to refund credit:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Credits] Unexpected error in refundCredit:', error);
    return false;
  }
}

