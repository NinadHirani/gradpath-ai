import { createServerClient } from "@supabase/ssr";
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

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected paths that require authentication
  const protectedPaths = ["/dashboard", "/copilot", "/study", "/pyq-analysis", "/career", "/flashcards", "/teacher", "/recruiter"];
  const isProtected = protectedPaths.some((path) => request.nextUrl.pathname.startsWith(path));

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Unified Profile Fetch (Gating + Role check)
  if (user) {
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("onboarding_complete, role")
      .eq("user_id", user.id)
      .single();

    // 1. Onboarding gate
    if (!request.nextUrl.pathname.startsWith("/onboarding") && !request.nextUrl.pathname.startsWith("/auth")) {
      const isDeferred = request.cookies.get("onboarding_deferred")?.value === "true";
      if (!profile?.onboarding_complete && !isDeferred) {
        const url = request.nextUrl.clone();
        url.pathname = "/onboarding";
        return NextResponse.redirect(url);
      }
    }

    // 2. Role-based route gating
    const pathname = request.nextUrl.pathname;
    const roleRestrictedRoutes = [
      { prefix: "/teacher", allowedRoles: ["teacher", "admin"] },
      { prefix: "/recruiter", allowedRoles: ["recruiter", "admin"] },
      { prefix: "/admin", allowedRoles: ["admin"] },
    ];

    for (const route of roleRestrictedRoutes) {
      if (pathname.startsWith(route.prefix)) {
        if (profile && !route.allowedRoles.includes((profile as any).role)) {
          const url = request.nextUrl.clone();
          url.pathname = "/dashboard";
          url.searchParams.set("error", "unauthorized_role");
          return NextResponse.redirect(url);
        }
      }
    }
  }

  // Auth redirect gate
  if (user && request.nextUrl.pathname.startsWith("/auth") && !request.nextUrl.pathname.startsWith("/auth/callback")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
