import { supabase, supabaseAdmin } from "@/lib/supabase";
import { updateUserProfile, getUserProfile } from "./user-profile-json";

/**
 * Checks if the onboarding flow should be shown for the current user.
 */
export async function shouldShowOnboarding(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("preferences, onboarding_complete")
    .eq("user_id", user.id)
    .single();

  if (error || !profile) {
    // If profile not found, check the local JSON profile as a fallback
    const localProfile = getUserProfile(user.id);
    return !localProfile?.onboarding_complete;
  }

  // Check both root-level and preferences JSONB column for the onboarding status
  const prefs = profile.preferences as Record<string, any> || {};
  const rootComplete = profile.onboarding_complete === true;
  const prefsComplete = prefs.onboarding_complete === true;
  return !(rootComplete || prefsComplete);
}

/**
 * Marks onboarding as complete for the specified user ID in both Supabase and local JSON store.
 */
export async function markOnboardingComplete(userId: string) {
  const dbClient = supabaseAdmin || supabase;

  // Load current preferences from Supabase
  const { data: profile } = await dbClient
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  const currentPrefs = profile?.preferences as Record<string, any> || {};

  // Try to update Supabase. Store onboarding_complete inside preferences and at root level.
  try {
    await dbClient
      .from("user_profiles")
      .upsert({
        user_id: userId,
        email: profile?.email || "",
        onboarding_complete: true,
        preferences: {
          ...currentPrefs,
          onboarding_complete: true,
        },
      }, { onConflict: "user_id" });
  } catch (error) {
    console.error("[Onboarding] Failed to update user_profiles table:", error);
  }

  // Update local file storage fallback
  const localProfile = getUserProfile(userId);
  updateUserProfile(userId, {
    ...localProfile,
    onboarding_complete: true,
  });
}
