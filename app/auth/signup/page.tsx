"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Loader2, ArrowRight, UserPlus, Sparkles, GraduationCap, BookOpen, Briefcase } from "lucide-react";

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

  if (success) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-10 rounded-2xl shadow-2xl text-center animate-in zoom-in duration-500">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500 bg-opacity-10 rounded-full mb-6">
            <Mail className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-4">Check your inbox</h1>
          <p className="text-[var(--text-secondary)] mb-8">
            We sent a confirmation link to <strong>{email}</strong>. Click it to activate your
            account — you'll be signed in automatically afterward.
          </p>
          <button
            onClick={() => router.push("/auth/login")}
            className="w-full bg-[var(--bg-tertiary)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-semibold py-3 px-4 rounded-xl transition-all"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-[var(--accent-secondary)] opacity-5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--accent-primary)] opacity-5 blur-[120px] rounded-full"></div>
      </div>

      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-8 rounded-2xl shadow-2xl backdrop-blur-xl">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-[var(--accent-secondary)] bg-opacity-10 rounded-xl mb-4">
              <UserPlus className="w-6 h-6 text-[var(--accent-secondary)]" />
            </div>
            <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">Create Account</h1>
            <p className="text-[var(--text-secondary)] mt-2">Start your academic journey</p>
          </div>

          <form onSubmit={handleSignup} className="space-y-5">
            {/* Role Selector */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2.5 ml-1">I am a...</label>
              <div className="grid grid-cols-3 gap-2">
                {ROLE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRole(option.value)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center ${
                      role === option.value
                        ? "border-[var(--accent-secondary)] bg-[var(--accent-secondary)] bg-opacity-10 text-[var(--accent-secondary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:border-[var(--border-default)]"
                    }`}
                  >
                    {option.icon}
                    <span className="text-xs font-semibold">{option.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-[var(--text-tertiary)] mt-2 ml-1">
                {ROLE_OPTIONS.find((o) => o.value === role)?.description}
              </p>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-[var(--text-tertiary)] group-focus-within:text-[var(--accent-secondary)] transition-colors" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:ring-2 focus:ring-[var(--accent-secondary)] focus:border-transparent outline-none transition-all"
                  placeholder="name@university.edu"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-[var(--text-tertiary)] group-focus-within:text-[var(--accent-secondary)] transition-colors" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:ring-2 focus:ring-[var(--accent-secondary)] focus:border-transparent outline-none transition-all"
                  placeholder="Min. 6 characters"
                  minLength={6}
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-500 bg-opacity-10 border border-red-500/20 text-red-500 text-sm animate-in shake duration-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[var(--text-primary)] hover:bg-[#000] text-[var(--bg-primary)] font-semibold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center group active:scale-[0.98]"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Join as {ROLE_OPTIONS.find((o) => o.value === role)?.label}
                  <Sparkles className="ml-2 w-5 h-5 group-hover:scale-110 transition-transform text-yellow-400" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-subtle)]"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[var(--bg-secondary)] px-3 text-[var(--text-tertiary)] font-medium">Or continue with</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full bg-[var(--bg-tertiary)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-medium py-3 px-4 rounded-xl border border-[var(--border-subtle)] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] text-center">
            <p className="text-[var(--text-secondary)] text-sm">
              Already have an account?{" "}
              <Link href="/auth/login" className="text-[var(--accent-secondary)] font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
        
        <div className="mt-8 text-center">
          <Link href="/" className="text-[var(--text-tertiary)] text-xs hover:text-[var(--text-secondary)] transition-colors uppercase tracking-widest font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
