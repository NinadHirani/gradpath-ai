import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { DEFAULT_USER_ID } from "@/lib/config";
import { cookies } from "next/headers";

type ResolveUserOptions = {
  allowAnonymousInDev?: boolean;
  allowAnonymous?: boolean;
};

type ResolveUserResult =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

export async function resolveRequestUserId(
  request: NextRequest,
  options: ResolveUserOptions = {}
): Promise<ResolveUserResult> {
  const { allowAnonymousInDev = true, allowAnonymous = false } = options;
  const isProduction = process.env.NODE_ENV === "production";
  const requireAuth = isProduction || process.env.REQUIRE_AUTH === "true";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (requireAuth && (!supabaseUrl || !supabaseAnonKey)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication is required but Supabase auth is not configured" },
        { status: 500 }
      ),
    };
  }

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const cookieStore = await cookies();
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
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
              // This can be ignored if you have middleware refreshing
              // sessions.
            }
          },
        },
      });

      const { data: { user }, error } = await supabase.auth.getUser();
      if (!error && user?.id) {
        return { ok: true, userId: user.id };
      }
    } catch (err) {
      console.error("[Auth] Error resolving user:", err);
    }
  }

  if (allowAnonymous || (!requireAuth && allowAnonymousInDev)) {
    return { ok: true, userId: DEFAULT_USER_ID };
  }

  return {
    ok: false,
    response: NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    ),
  };
}
