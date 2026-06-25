"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import { AuthPrimaryButton } from "@/app/components/auth/AuthButton";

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
    <AuthCard
      icon={<AlertTriangle />}
      title="Sign-in failed"
      subtitle={
        friendlyMessage ||
        "This can happen if the sign-in link expired, was already used, or the request was cancelled."
      }
    >
      {/* Technical reason */}
      {reason && (
        <div
          style={{
            marginBottom: "20px",
            padding: "12px 14px",
            background: "rgba(255, 107, 107, 0.08)",
            border: "1px solid rgba(255, 107, 107, 0.2)",
            borderRadius: "10px",
          }}
        >
          <p
            style={{
              fontSize: "11px",
              color: "#FF6B6B",
              fontFamily: "monospace",
              wordBreak: "break-all",
              margin: 0,
            }}
          >
            {reason}
          </p>
        </div>
      )}

      <Link href="/auth/login" style={{ textDecoration: "none" }}>
        <AuthPrimaryButton type="button">
          <RefreshCw style={{ width: 16, height: 16 }} />
          Try signing in again
        </AuthPrimaryButton>
      </Link>

      <Link
        href="/auth/signup"
        className="auth-btn-google"
        style={{ textDecoration: "none", marginBottom: "16px" }}
      >
        Create a new account
      </Link>

      {/* Common troubleshooting */}
      <div
        style={{
          marginTop: "16px",
          paddingTop: "16px",
          borderTop: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <p
          style={{
            fontSize: "11px",
            fontWeight: 600,
            color: "rgba(255,255,255,0.35)",
            textTransform: "uppercase",
            letterSpacing: "1px",
            marginBottom: "10px",
          }}
        >
          Common causes
        </p>
        <ul
          style={{
            fontSize: "12px",
            color: "rgba(255,255,255,0.35)",
            paddingLeft: "16px",
            margin: 0,
            lineHeight: 1.8,
          }}
        >
          <li>The confirmation link was already used once</li>
          <li>The link expired (links expire after 1 hour)</li>
          <li>You opened the link in a different browser from where you signed up</li>
          <li>Pop-up blocker interfered with sign-in</li>
          <li>Google OAuth not configured in Supabase</li>
        </ul>
      </div>
    </AuthCard>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <Suspense
      fallback={
        <div
          className="auth-page"
          style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              border: "2px solid rgba(255,255,255,0.3)",
              borderTopColor: "transparent",
              borderRadius: "50%",
            }}
            className="auth-spinner"
          />
        </div>
      }
    >
      <AuthCodeErrorContent />
    </Suspense>
  );
}
