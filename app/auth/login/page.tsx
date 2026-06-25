"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, ArrowRight } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import AuthInput from "@/app/components/auth/AuthInput";
import { AuthPrimaryButton, AuthGoogleButton, AuthDivider } from "@/app/components/auth/AuthButton";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setError("Please check your inbox to confirm your email address before signing in.");
          return;
        }
        throw error;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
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

  return (
    <AuthCard
      icon={<Lock />}
      title="Welcome Back"
      subtitle={<>Sign in to your <em>academic strategist</em></>}
    >
      <form onSubmit={handleLogin}>
        <AuthInput
          id="login-email"
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@university.edu"
          required
          icon={<Mail />}
        />

        <AuthInput
          id="login-password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          labelAction={
            <Link href="/auth/forgot-password">Forgot password?</Link>
          }
        />

        {error && <div className="auth-error-message">{error}</div>}

        <AuthPrimaryButton isLoading={isLoading}>
          Sign In <ArrowRight />
        </AuthPrimaryButton>
      </form>

      <AuthDivider />

      <AuthGoogleButton onClick={handleGoogleLogin} />

      <p className="auth-signup-link">
        Don&apos;t have an account?{" "}
        <Link href="/auth/signup">Sign up for free</Link>
      </p>
    </AuthCard>
  );
}
