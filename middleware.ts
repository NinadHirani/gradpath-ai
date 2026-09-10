import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // CRITICAL: Skip middleware entirely for auth callback.
  // The callback route handles its own Supabase session exchange.
  // Running getUser() here races with exchangeCodeForSession/verifyOtp
  // and can corrupt the session cookies.
  if (request.nextUrl.pathname.startsWith("/auth/callback")) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const isConfigured = Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.startsWith('[') &&
    !supabaseAnonKey.startsWith('[') &&
    (supabaseUrl.startsWith('http://') || supabaseUrl.startsWith('https://'))
  );

  // Protected paths that require authentication
  const protectedPaths = ["/copilot", "/study", "/pyq-analysis", "/career", "/flashcards"];
  const isProtected = protectedPaths.some((path) => request.nextUrl.pathname.startsWith(path));

  // If Supabase is not configured, redirect protected routes to login or let public routes through
  if (!isConfigured) {
    if (isProtected) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.searchParams.set("next", request.nextUrl.pathname);
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseAnonKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  let user = null;
  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    user = authUser;
  } catch (authError) {
    console.warn("[Middleware] Auth getUser error:", authError);
  }

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Redirect deleted legacy routes to home
  if (
    request.nextUrl.pathname.startsWith("/dashboard") ||
    request.nextUrl.pathname.startsWith("/teacher") ||
    request.nextUrl.pathname.startsWith("/recruiter")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Unified Profile Fetch (Gating + Role check)
  if (user) {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const canUseAdmin = Boolean(
      serviceKey &&
      !serviceKey.startsWith('[') &&
      supabaseUrl
    );

    const supabaseAdmin = canUseAdmin
      ? createClient(supabaseUrl!, serviceKey!, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
      : null;

    const dbClient = supabaseAdmin || supabase;

    const { data: profile, error: profileError } = await dbClient
      .from("user_profiles")
      .select("preferences, onboarding_complete, role")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      console.error("[Middleware] Profile fetch error:", profileError.message, "for user:", user.id);
    }

    const prefs = (profile?.preferences as Record<string, any>) || {};
    const onboardingComplete = profile?.onboarding_complete === true || prefs.onboarding_complete === true;
    const userRole = profile?.role || prefs.role || "student";

    console.log("[Middleware Debug] Path:", request.nextUrl.pathname, "onboardingComplete:", onboardingComplete, "userRole:", userRole);

    // 1. Onboarding gate
    if (!request.nextUrl.pathname.startsWith("/onboarding") && !request.nextUrl.pathname.startsWith("/auth") && !request.nextUrl.pathname.startsWith("/api")) {
      const isDeferred = request.cookies.get("onboarding_deferred")?.value === "true";
      if (!onboardingComplete && !isDeferred) {
        const url = request.nextUrl.clone();
        url.pathname = "/onboarding";
        return NextResponse.redirect(url);
      }
    }

    // 2. Role-based route gating
    const pathname = request.nextUrl.pathname;
    const roleRestrictedRoutes = [
      { prefix: "/admin", allowedRoles: ["admin"] },
    ];

    for (const route of roleRestrictedRoutes) {
      if (pathname.startsWith(route.prefix)) {
        if (!route.allowedRoles.includes(userRole)) {
          const url = request.nextUrl.clone();
          url.pathname = "/";
          url.searchParams.set("error", "unauthorized_role");
          return NextResponse.redirect(url);
        }
      }
    }
  }

  // Auth redirect gate
  if (user && request.nextUrl.pathname.startsWith("/auth") && !request.nextUrl.pathname.startsWith("/auth/callback")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
