"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { CheckCircle, XCircle, AlertCircle, Loader2, RefreshCw, ExternalLink } from "lucide-react";

interface CheckResult {
  name: string;
  status: "pass" | "fail" | "warn" | "loading";
  detail: string;
  action?: string;
}

export default function AuthDebugPage() {
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(true);

  const runChecks = async () => {
    const results: CheckResult[] = [];

    // 1. Check Supabase URL
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    results.push({
      name: "Supabase URL",
      status: url ? "pass" : "fail",
      detail: url ? url : "NEXT_PUBLIC_SUPABASE_URL is missing",
    });

    // 2. Check Supabase Anon Key
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    results.push({
      name: "Supabase Anon Key",
      status: anonKey ? "pass" : "fail",
      detail: anonKey
        ? `Set (${anonKey.slice(0, 20)}...)`
        : "NEXT_PUBLIC_SUPABASE_ANON_KEY is missing",
    });

    // 3. Ping Supabase
    try {
      const { error } = await supabase.auth.getSession();
      results.push({
        name: "Supabase Connection",
        status: error ? "fail" : "pass",
        detail: error ? `Connection error: ${error.message}` : "Connected successfully",
      });
    } catch (e: any) {
      results.push({
        name: "Supabase Connection",
        status: "fail",
        detail: `Exception: ${e.message}`,
      });
    }

    // 4. Check callback URL
    const callbackUrl = `${window.location.origin}/auth/callback`;
    results.push({
      name: "Expected Callback URL",
      status: "warn",
      detail: `This URL must be in Supabase > Auth > URL Configuration > Redirect URLs: ${callbackUrl}`,
      action: `${url}/project/default/auth/url-configuration`,
    });

    // 5. Check Google OAuth by listing providers (not possible client-side, but check config)
    results.push({
      name: "Google OAuth Setup",
      status: "warn",
      detail:
        "Cannot verify programmatically. Check Supabase > Auth > Providers > Google has Client ID and Secret set.",
      action: `${url}/project/default/auth/providers`,
    });

    // 6. Check Google Cloud Console redirect URI
    const supabaseProjectRef = url?.replace("https://", "").replace(".supabase.co", "");
    results.push({
      name: "Google Cloud Console Redirect URI",
      status: "warn",
      detail: `In Google Cloud Console, Authorized redirect URIs must include: https://${supabaseProjectRef}.supabase.co/auth/v1/callback`,
      action: "https://console.cloud.google.com/apis/credentials",
    });

    // 7. Test Google OAuth (will redirect)
    results.push({
      name: "Test Google OAuth",
      status: "warn",
      detail: "Click the button below to test Google OAuth — if it fails, check the reasons above.",
    });

    setChecks(results);
    setRunning(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runChecks();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleTestGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    if (error) {
      alert(`Google OAuth error: ${error.message}`);
    }
  };

  const StatusIcon = ({ status }: { status: CheckResult["status"] }) => {
    if (status === "loading") return <Loader2 className="w-5 h-5 animate-spin text-blue-400" />;
    if (status === "pass") return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === "fail") return <XCircle className="w-5 h-5 text-red-500" />;
    return <AlertCircle className="w-5 h-5 text-yellow-500" />;
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">
            Auth Debug Panel
          </h1>
          <p className="text-[var(--text-secondary)]">
            Diagnoses why Google OAuth or email login might be failing.
          </p>
        </div>

        <div className="space-y-3 mb-8">
          {running && checks.length === 0 ? (
            <div className="flex items-center gap-3 p-4 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-subtle)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
              <span className="text-[var(--text-secondary)]">Running checks…</span>
            </div>
          ) : (
            checks.map((check, i) => (
              <div
                key={i}
                className={`p-4 rounded-xl border ${
                  check.status === "pass"
                    ? "bg-green-500/5 border-green-500/20"
                    : check.status === "fail"
                    ? "bg-red-500/5 border-red-500/20"
                    : "bg-yellow-500/5 border-yellow-500/20"
                }`}
              >
                <div className="flex items-start gap-3">
                  <StatusIcon status={check.status} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--text-primary)] text-sm">{check.name}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-all">{check.detail}</p>
                    {check.action && (
                      <a
                        href={check.action}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs text-[var(--accent-primary)] hover:underline"
                      >
                        Open in Supabase / Google Console
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={runChecks}
            disabled={running}
            className="flex items-center gap-2 px-4 py-2.5 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl text-sm font-medium hover:bg-[var(--bg-tertiary)] transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${running ? "animate-spin" : ""}`} />
            Re-run checks
          </button>

          <button
            onClick={handleTestGoogle}
            className="flex items-center gap-2 px-4 py-2.5 bg-[var(--accent-primary)] text-white rounded-xl text-sm font-semibold hover:bg-[var(--accent-primary-hover)] transition-all"
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path fill="white" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="white" opacity="0.7" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            </svg>
            Test Google OAuth
          </button>
        </div>
      </div>
    </div>
  );
}
