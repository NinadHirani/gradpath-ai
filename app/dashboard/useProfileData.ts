import { useEffect, useState } from 'react';
import type { UserProfileData } from '@/lib/user-profile-json';

/**
 * Hook to load user profile from JSON file
 * Uses server action to read the profile data
 */
export function useProfileData(userId: string = 'anonymous') {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        // In production, this would call an API endpoint
        // For now, we'll fetch the raw file (this is client-side for demo)
        const response = await fetch(`/api/profile?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
          setLastUpdated(new Date());
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [userId]);

  return { profile, loading, lastUpdated };
}
