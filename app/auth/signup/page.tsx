"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Sparkles, UserPlus, CheckCircle } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import AuthInput from "@/app/components/auth/AuthInput";
import { AuthPrimaryButton, AuthGoogleButton, AuthDivider } from "@/app/components/auth/AuthButton";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Use the API route which creates profile + credits + session
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: "student" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      // Try to sign in immediately — this will only work if email
      // confirmation is DISABLED in Supabase. Otherwise we show
      // the "check your inbox" screen.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Email confirmation is required — show the "check inbox" screen
        // This is the expected path when Supabase has email verification ON
        setSuccess(true);
        return;
      }

      // Email confirmation is off — user is signed in directly
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to create account");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    if (error) setError(error.message);
  };

  // ── Success State (check your inbox) ──────────────────────────
  if (success) {
    return (
      <AuthCard
        icon={<CheckCircle />}
        title="Check your inbox"
        subtitle={
          <>
            We sent a confirmation link to <strong style={{ color: "#fff" }}>{email}</strong>
          </>
        }
      >
        <p
          style={{
            fontSize: "14px",
            color: "rgba(255,255,255,0.55)",
            textAlign: "center",
            marginBottom: "24px",
            lineHeight: 1.6,
          }}
        >
          Click the link in your email to activate your account — you&apos;ll be signed in
          automatically afterward.
        </p>
        <AuthPrimaryButton type="button" onClick={() => router.push("/auth/login")}>
          Go to Login
        </AuthPrimaryButton>
      </AuthCard>
    );
  }

  // ── Main Signup Form ──────────────────────────────────────────
  return (
    <AuthCard
      icon={<UserPlus />}
      title="Create Account"
      subtitle="Start your academic journey"
    >
      <form onSubmit={handleSignup}>

        <AuthInput
          id="signup-email"
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@university.edu"
          required
          icon={<Mail />}
        />

        <AuthInput
          id="signup-password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 6 characters"
          required
          minLength={6}
          icon={<Lock />}
        />

        {error && <div className="auth-error-message">{error}</div>}

        <AuthPrimaryButton isLoading={isLoading}>
          Create Account{" "}
          <Sparkles style={{ width: 18, height: 18 }} />
        </AuthPrimaryButton>
      </form>

      <AuthDivider />

      <AuthGoogleButton onClick={handleGoogleLogin} />

      <p className="auth-signup-link">
        Already have an account?{" "}
        <Link href="/auth/login">Sign in</Link>
      </p>
    </AuthCard>
  );
}
