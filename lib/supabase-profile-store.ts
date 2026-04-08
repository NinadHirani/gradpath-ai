/**
 * Supabase Profile Store - Migrate from JSON to Supabase for persistence
 * This replaces lib/user-profile-json.ts for production use
 */

import { supabase } from './supabase';
import type { UserProfileData } from './user-profile-json';

/**
 * Load user profile from Supabase student_profiles table
 * Falls back to empty profile if user doesn't exist yet
 */
export async function getStudentProfileSupabase(userId: string): Promise<UserProfileData> {
  try {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows found (expected for new users)
      console.error('[Supabase Profile] Error loading profile:', error);
    }

    if (data) {
      return {
        name: data.name,
        university: data.university,
        degree: data.degree,
        location: data.location,
        job: data.job,
        weakAreas: data.weak_areas || [],
        strongAreas: data.strong_areas || [],
        facts: data.facts || [],
        lastUpdated: data.updated_at,
        createdAt: data.created_at,
      };
    }
  } catch (error) {
    console.error('[Supabase Profile] Exception:', error);
  }

  // Return empty profile for new users
  return {
    createdAt: new Date().toISOString(),
  };
}

/**
 * Save/update user profile to Supabase
 */
export async function saveStudentProfileSupabase(
  userId: string,
  profile: UserProfileData
): Promise<UserProfileData> {
  try {
    const { data, error } = await supabase
      .from('student_profiles')
      .upsert(
        {
          user_id: userId,
          name: profile.name,
          university: profile.university,
          degree: profile.degree,
          location: profile.location,
          job: profile.job,
          weak_areas: profile.weakAreas || [],
          strong_areas: profile.strongAreas || [],
          facts: profile.facts || [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) {
      console.error('[Supabase Profile] Error saving profile:', error);
      throw error;
    }

    console.log('[Supabase Profile] Profile saved successfully');
    return profile;
  } catch (error) {
    console.error('[Supabase Profile] Exception:', error);
    throw error;
  }
}

/**
 * Migration helper: Move profile from JSON to Supabase
 * Call this once during setup/initialization
 */
export async function migrateProfileFromJSON(
  userId: string,
  jsonProfile: UserProfileData
): Promise<void> {
  try {
    console.log('[Migration] Starting JSON → Supabase migration for user:', userId);

    // Check if profile already exists in Supabase
    const existing = await getStudentProfileSupabase(userId);
    if (existing.strongAreas?.length || existing.weakAreas?.length) {
      console.log('[Migration] Profile already exists in Supabase, skipping migration');
      return;
    }

    // Save JSON profile to Supabase
    await saveStudentProfileSupabase(userId, jsonProfile);
    console.log('[Migration] ✓ Profile migrated successfully');
  } catch (error) {
    console.error('[Migration] Failed:', error);
  }
}

/**
 * Get all profiles with weak areas (for analytics)
 * Used by teacher dashboard to see class-level patterns
 */
export async function getAllWeakAreasSupabase(classStudentIds: string[]): Promise<Record<string, string[]>> {
  try {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('user_id, weak_areas')
      .in('user_id', classStudentIds);

    if (error) {
      console.error('[Analytics] Error fetching weak areas:', error);
      return {};
    }

    const result: Record<string, string[]> = {};
    data?.forEach(row => {
      result[row.user_id] = row.weak_areas || [];
    });

    return result;
  } catch (error) {
    console.error('[Analytics] Exception:', error);
    return {};
  }
}

/**
 * Aggregate weak areas across class
 * Returns most common weak areas + frequency
 */
export async function getClassWeakAreasAggregated(classStudentIds: string[]): Promise<Array<{ topic: string; studentCount: number }>> {
  try {
    const allWeak = await getAllWeakAreasSupabase(classStudentIds);

    const topicCount = new Map<string, number>();
    Object.values(allWeak).forEach(areas => {
      areas.forEach(area => {
        topicCount.set(area, (topicCount.get(area) || 0) + 1);
      });
    });

    return Array.from(topicCount.entries())
      .map(([topic, count]) => ({ topic, studentCount: count }))
      .sort((a, b) => b.studentCount - a.studentCount)
      .slice(0, 10);
  } catch (error) {
    console.error('[Analytics] Aggregation failed:', error);
    return [];
  }
}
