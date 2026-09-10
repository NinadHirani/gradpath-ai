import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * GET /auth/callback
 *
 * Handles ALL Supabase auth redirects:
 *  1. OAuth (Google) — receives `code` param
 *  2. Email confirmation — receives `token_hash` + `type` params
 *  3. Magic link — receives `token_hash` + `type` params
 *  4. Password recovery — receives `token_hash` + `type=recovery`
 *  5. Error redirects — receives `error` + `error_description` params
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  // Where to redirect after successful auth
  const next = searchParams.get("next") ?? "/";

  // ── 1. Handle Supabase error redirects ────────────────────────────
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  if (error) {
    console.error("[auth/callback] Supabase error redirect:", error, errorDescription);
    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("reason", errorDescription || error);
    return NextResponse.redirect(errorUrl.toString());
  }

  // ── Build the SSR Supabase client ─────────────────────────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.startsWith('[') || !supabaseUrl.startsWith('http')) {
    console.error("[auth/callback] Supabase credentials not configured");
    return NextResponse.redirect(new URL("/auth/login?error=missing_config", origin));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing sessions.
          }
        },
      },
    }
  );

  // ── 2. Handle token_hash (email confirmation, magic link, recovery) ──
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  if (tokenHash && type) {
    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as any,
    });

    if (!verifyError) {
      // Successful verification — redirect to intended page
      const redirectUrl = new URL(next, origin);
      return NextResponse.redirect(redirectUrl.toString());
    }

    console.error("[auth/callback] verifyOtp error:", verifyError.message);
    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("reason", verifyError.message);
    return NextResponse.redirect(errorUrl.toString());
  }

  // ── 3. Handle OAuth code exchange (Google, GitHub, etc.) ──────────
  const code = searchParams.get("code");

  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError) {
      // Successful auth — redirect to the intended page
      const redirectUrl = new URL(next, origin);
      return NextResponse.redirect(redirectUrl.toString());
    }

    console.error("[auth/callback] exchangeCodeForSession error:", exchangeError.message);
    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("reason", exchangeError.message);
    return NextResponse.redirect(errorUrl.toString());
  }

  // ── 4. No recognizable params — redirect to error page ────────────
  console.error("[auth/callback] No code, token_hash, or error in query params");
  return NextResponse.redirect(
    new URL("/auth/auth-code-error", origin).toString()
  );
}
