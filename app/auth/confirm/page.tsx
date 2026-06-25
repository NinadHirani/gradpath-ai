"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, CheckCircle } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import { AuthPrimaryButton } from "@/app/components/auth/AuthButton";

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
      <AuthCard
        icon={<CheckCircle />}
        title="Confirmation Failed"
        subtitle="Something went wrong while confirming your account"
      >
        <div className="auth-error-message">{error}</div>
        <AuthPrimaryButton type="button" onClick={() => router.push("/auth/login")}>
          Go to Login
        </AuthPrimaryButton>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={<CheckCircle />}
      title="Confirming..."
      subtitle="We're verifying your account"
    >
      <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
        <Loader2 style={{ width: 32, height: 32, color: "white" }} className="auth-spinner" />
      </div>
      <p style={{ color: "rgba(255,255,255,0.55)", textAlign: "center", fontSize: 14 }}>
        Confirming your account…
      </p>
    </AuthCard>
  );
}
