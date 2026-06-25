"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Mail, ArrowRight, CheckCircle } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import AuthInput from "@/app/components/auth/AuthInput";
import { AuthPrimaryButton } from "@/app/components/auth/AuthButton";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });

      if (error) throw error;

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to send reset email");
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <AuthCard
        icon={<CheckCircle />}
        title="Check your inbox"
        subtitle={
          <>
            We sent a password reset link to <strong style={{ color: "#fff" }}>{email}</strong>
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
          Click the link in your email to reset your password. The link expires in 1 hour.
        </p>
        <Link href="/auth/login" style={{ textDecoration: "none" }}>
          <AuthPrimaryButton type="button">
            Back to Login <ArrowRight />
          </AuthPrimaryButton>
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M22 7l-10 7L2 7" />
        </svg>
      }
      title="Forgot Password"
      subtitle="Enter your email to receive a reset link"
    >
      <form onSubmit={handleResetRequest}>
        <AuthInput
          id="forgot-email"
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@university.edu"
          required
          icon={<Mail />}
        />

        {error && <div className="auth-error-message">{error}</div>}

        <AuthPrimaryButton isLoading={isLoading}>
          Send Reset Link <ArrowRight />
        </AuthPrimaryButton>
      </form>

      <p className="auth-signup-link" style={{ marginTop: "8px" }}>
        Remember your password?{" "}
        <Link href="/auth/login">Sign in</Link>
      </p>
    </AuthCard>
  );
}
