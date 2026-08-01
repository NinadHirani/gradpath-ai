'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

/**
 * Hook to listen for real-time updates to the user's profile,
 * specifically watching for the subscription_tier to change to 'pro'.
 */
export function usePaymentRealtime(userId?: string) {
  const [isPro, setIsPro] = useState<boolean>(false);
  const supabase = createClient();

  useEffect(() => {
    if (!userId) return;

    // Initial check just in case it already updated
    const checkStatus = async () => {
      const { data } = await supabase
        .from('user_profiles')
        .select('subscription_tier')
        .eq('user_id', userId)
        .single();
      
      if (data?.subscription_tier === 'pro') {
        setIsPro(true);
      }
    };
    checkStatus();

    // Subscribe to realtime updates on user_profiles
    const channel = supabase
      .channel(`payment-status-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_profiles',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log('[Realtime] Profile updated:', payload);
          if (payload.new && payload.new.subscription_tier === 'pro') {
            setIsPro(true);
            toast.success('Payment successful! Your account has been upgraded to Pro.', {
              duration: 5000,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, supabase]);

  return { isPro };
}
