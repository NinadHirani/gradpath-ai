import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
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
    // Redirect to login if trying to access protected route without being logged in
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Role-based route gating
  if (user) {
    const pathname = request.nextUrl.pathname;

    // Check role-restricted routes
    const roleRestrictedRoutes = [
      { prefix: "/teacher", allowedRoles: ["teacher", "admin"] },
      { prefix: "/recruiter", allowedRoles: ["recruiter", "admin"] },
    ];

    for (const route of roleRestrictedRoutes) {
      if (pathname.startsWith(route.prefix)) {
        try {
          // Fetch user profile to check role
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("user_id", user.id)
            .single();

          if (profile && !route.allowedRoles.includes(profile.role)) {
            // User doesn't have the required role — redirect to dashboard
            const url = request.nextUrl.clone();
            url.pathname = "/dashboard";
            url.searchParams.set("error", "unauthorized_role");
            return NextResponse.redirect(url);
          }
        } catch {
          // If profile check fails (table doesn't exist yet), allow access
          console.warn("[Middleware] Role check failed, allowing access");
        }
      }
    }
  }

  // Redirect to dashboard if trying to access auth pages while already logged in
  if (user && request.nextUrl.pathname.startsWith("/auth") && !request.nextUrl.pathname.startsWith("/auth/callback")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
