"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";

function AuthCodeErrorContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");

  // Map common Supabase error messages to user-friendly text
  const getFriendlyMessage = (raw: string | null) => {
    if (!raw) return null;
    const lower = raw.toLowerCase();
    if (lower.includes("expired") || lower.includes("otp_expired"))
      return "Your sign-in link has expired. Links are valid for 1 hour.";
    if (lower.includes("already used") || lower.includes("otp_disabled"))
      return "This link has already been used. Each link can only be used once.";
    if (lower.includes("invalid") || lower.includes("otp_invalid"))
      return "The sign-in link is invalid. It may have been corrupted.";
    if (lower.includes("flow_state_not_found"))
      return "Your browser session expired. Please try signing in from the same browser where you started.";
    if (lower.includes("access_denied"))
      return "Access was denied. The sign-in request may have been cancelled.";
    return null;
  };

  const friendlyMessage = getFriendlyMessage(reason);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-red-500 opacity-5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-500 opacity-5 blur-[120px] rounded-full"></div>
      </div>

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-10 rounded-2xl shadow-2xl backdrop-blur-xl">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-500/10 rounded-2xl mb-6 ring-1 ring-red-500/20">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>

          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-3">
            Sign-in failed
          </h1>

          <p className="text-[var(--text-secondary)] mb-4 leading-relaxed">
            {friendlyMessage ||
              "This can happen if the sign-in link expired, was already used, or the request was cancelled. Please try again."}
          </p>

          {/* Show technical reason when present */}
          {reason && (
            <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-left">
              <p className="text-xs text-red-400 font-mono break-all">{reason}</p>
            </div>
          )}

          <div className="space-y-3">
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center gap-2 w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-[var(--accent-primary)]/20 transition-all active:scale-[0.98]"
            >
              <RefreshCw className="w-4 h-4" />
              Try signing in again
            </Link>

            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center gap-2 w-full bg-[var(--bg-tertiary)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] font-medium py-3 px-4 rounded-xl border border-[var(--border-subtle)] transition-all active:scale-[0.98]"
            >
              Create a new account
            </Link>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full text-[var(--text-tertiary)] font-medium py-3 px-4 rounded-xl transition-all hover:text-[var(--text-secondary)] active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to home
            </Link>
          </div>

          {/* Common troubleshooting */}
          <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] text-left space-y-2">
            <p className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-3">
              Common causes
            </p>
            <ul className="text-xs text-[var(--text-tertiary)] space-y-1.5 list-disc list-inside">
              <li>The confirmation link was already used once</li>
              <li>The link expired (links expire after 1 hour)</li>
              <li>You opened the link in a different browser from where you signed up</li>
              <li>Pop-up blocker interfered with sign-in</li>
              <li>Google OAuth not configured in Supabase</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
          <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AuthCodeErrorContent />
    </Suspense>
  );
}
