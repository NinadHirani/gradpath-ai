"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Sparkles, GraduationCap, BookOpen, Briefcase, CheckCircle, UserPlus } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import AuthInput from "@/app/components/auth/AuthInput";
import { AuthPrimaryButton, AuthGoogleButton, AuthDivider } from "@/app/components/auth/AuthButton";

type UserRole = "student" | "teacher" | "recruiter";

const ROLE_OPTIONS: { value: UserRole; label: string; description: string; icon: React.ReactNode }[] = [
  {
    value: "student",
    label: "Student",
    description: "Access AI-powered study tools, SRS, and PYQ analysis",
    icon: <GraduationCap className="w-5 h-5" />,
  },
  {
    value: "teacher",
    label: "Teacher",
    description: "Manage classes, upload curricula, and track student progress",
    icon: <BookOpen className="w-5 h-5" />,
  },
  {
    value: "recruiter",
    label: "Recruiter",
    description: "Post jobs and discover top-performing candidates",
    icon: <Briefcase className="w-5 h-5" />,
  },
];

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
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
        body: JSON.stringify({ email, password, role }),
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
      const redirectMap: Record<UserRole, string> = {
        student: "/dashboard",
        teacher: "/teacher/dashboard",
        recruiter: "/recruiter",
      };

      router.push(redirectMap[role]);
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
        {/* Role Selector */}
        <div className="auth-field-group">
          <label>I am a...</label>
          <div className="auth-role-selector">
            {ROLE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                className={`auth-role-option${role === option.value ? " active" : ""}`}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            ))}
          </div>
          <p className="auth-role-description">
            {ROLE_OPTIONS.find((o) => o.value === role)?.description}
          </p>
        </div>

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
          Join as {ROLE_OPTIONS.find((o) => o.value === role)?.label}{" "}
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
