"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

/**
 * /auth/confirm
 *
 * Handles hash-fragment-based email confirmation links from Supabase.
 * Supabase sometimes redirects confirmation links here with hash params:
 *   /auth/confirm#access_token=...&type=signup
 *
 * This page reads the hash, exchanges it via Supabase client, and redirects.
 */
export default function AuthConfirmPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleConfirmation = async () => {
      // Supabase handles hash-fragment auth automatically via onAuthStateChange
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        setError(sessionError.message);
        return;
      }

      if (session) {
        // User is confirmed and signed in — redirect to dashboard
        router.replace("/dashboard");
        return;
      }

      // No session yet — wait for Supabase to process the hash fragment
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (event === "SIGNED_IN" && session) {
            subscription.unsubscribe();
            router.replace("/dashboard");
          }
        }
      );

      // Timeout fallback
      setTimeout(() => {
        subscription.unsubscribe();
        setError("Confirmation timed out. The link may have expired.");
      }, 10000);
    };

    handleConfirmation();
  }, [router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] p-6">
        <div className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-10 rounded-2xl shadow-2xl text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <a
            href="/auth/login"
            className="text-[var(--accent-primary)] hover:underline font-semibold"
          >
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-primary)] mx-auto mb-4" />
        <p className="text-[var(--text-secondary)]">Confirming your account…</p>
      </div>
    </div>
  );
}
