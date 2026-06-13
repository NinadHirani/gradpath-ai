# Auth Fix Plan — Google OAuth + Email/Password

> You enabled Google and Email/Password providers in the Supabase dashboard, but the **frontend code for Google sign-in was never built**, and the **email/password flow has a confirmation-state bug**. Both are fixable without touching your DB schema.

---

## Issue 1 — Google Sign-In Has No Frontend Code (This Is Why It "Doesn't Work")

**Finding:** There is zero `signInWithOAuth` call anywhere in the codebase. No Google button exists on `/auth/login` or `/auth/signup`. Enabling the provider in Supabase only makes it *available* — the app still needs to call it.

### Fix — Add Google button to `app/auth/login/page.tsx`

```tsx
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
```

Add the button in the JSX, right after the closing `</form>`:

```tsx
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
```

Repeat the same for `app/auth/signup/page.tsx` (Google sign-up creates a session immediately, so role assignment will need to happen post-signup via the onboarding flow — Google users skip the `/api/auth/signup` role picker entirely).

> **Note:** For Google sign-ups, there's no `user_profiles` row yet (that row is currently only created inside `/api/auth/signup`, which Google users bypass). Your middleware already redirects users without `onboarding_complete = true` to `/onboarding`, and `/api/onboarding/complete` does an `upsert`, so this should self-heal — but confirm the `role` defaults sensibly (currently defaults to `'student'` per schema) for Google sign-ups since there's no role picker for them.

---

## Issue 2 — Missing `/auth/auth-code-error` Page (Causes Silent 404s)

**Finding:** `app/auth/callback/route.ts` redirects to `${origin}/auth/auth-code-error` whenever `exchangeCodeForSession` fails — but this page doesn't exist. If Google OAuth or email-confirmation exchange fails for *any* reason (misconfigured redirect URL, expired code, etc.), the user hits a raw Next.js 404 with no explanation.

### Fix — Create `app/auth/auth-code-error/page.tsx`

```tsx
import Link from "next/link";

export default function AuthCodeErrorPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md text-center bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-8 rounded-2xl">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Sign-in link expired or invalid</h1>
        <p className="text-[var(--text-secondary)] mb-6">
          This could happen if the link was already used, expired, or the sign-in was cancelled.
          Please try signing in again.
        </p>
        <Link
          href="/auth/login"
          className="inline-flex items-center justify-center w-full bg-[var(--accent-primary)] text-white font-semibold py-3 px-4 rounded-xl"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
```

---

## Issue 3 — Email/Password Signup → "Sign In" Loop When Email Confirmation Is On

**Finding:** In `app/auth/signup/page.tsx`:

1. Client POSTs to `/api/auth/signup` → creates the user via `auth.signUp()`.
2. Client immediately calls `supabase.auth.signInWithPassword(...)`.

**If "Confirm email" is enabled in your Supabase Auth settings** (likely true, since the signup route sets `emailRedirectTo`), step 2 will **always fail** with `Email not confirmed` — because the account exists but isn't verified yet. The code catches this and shows "Account Created! Please sign in to continue" — but clicking that button just sends the user to `/auth/login`, where `signInWithPassword` will fail again with the *same* error, with no explanation. This loop is very likely what "not working properly" looks like from the outside.

### Fix — Detect the confirmation-required case explicitly

In `handleSignup`, after the failed `signInWithPassword`, check the error message:

```tsx
const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

if (signInError) {
  if (signInError.message.toLowerCase().includes("email not confirmed")) {
    setSuccess(true); // show "check your inbox" message, NOT "please sign in"
  } else {
    setError(signInError.message);
  }
  return;
}
```

And update the success screen copy to be accurate:

```tsx
<h1 className="text-2xl font-bold text-[var(--text-primary)] mb-4">Check your inbox</h1>
<p className="text-[var(--text-secondary)] mb-8">
  We sent a confirmation link to <strong>{email}</strong>. Click it to activate your
  account — you'll be signed in automatically afterward.
</p>
```

> Also update `/auth/login` to surface this same case: if `signInWithPassword` returns `Email not confirmed`, show *"Check your inbox for the confirmation link"* instead of a generic "Failed to sign in" error.

---

## Issue 4 — Supabase Dashboard Configuration Checklist

These are settings in the Supabase dashboard (not code) that commonly cause "auth doesn't work" symptoms. Go through each:

- [ ] **Authentication → URL Configuration → Site URL** is set to your actual deployed URL (or `http://localhost:3000` for local dev) — wrong Site URL silently breaks email confirmation and OAuth redirects.
- [ ] **Authentication → URL Configuration → Redirect URLs** includes:
  - `http://localhost:3000/auth/callback` (dev)
  - `https://<your-production-domain>/auth/callback` (prod)
- [ ] **Authentication → Providers → Google** is enabled with a valid **Client ID** and **Client Secret** from Google Cloud Console.
- [ ] **Authentication → Providers → Email** — check whether "Confirm email" is ON or OFF. If OFF, remove the `signInWithPassword` retry logic entirely (Issue 3) since signup will return a session immediately.

---

## Issue 5 — Google Cloud Console Redirect URI

**Common mistake:** People put their *app's* callback URL (`https://yourapp.com/auth/callback`) into Google Cloud Console. That's wrong — Google needs to redirect back to **Supabase**, which then redirects to your app.

In Google Cloud Console → Credentials → OAuth 2.0 Client ID → **Authorized redirect URIs**, add exactly:

```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

(Find `<your-project-ref>` in your Supabase project URL.) Your app's `/auth/callback` route is only used as the *second* hop, configured in Issue 4's "Redirect URLs" — Google never talks to it directly.

---

## Issue 6 — Schema Duplication: `profiles` vs `user_profiles`

**Finding:** `supabase-schema.sql` defines `user_profiles` (with `user_id TEXT`), while `supabase/migrations/001_phase3_schema.sql` defines a **separate `profiles`** table (with `user_id UUID REFERENCES auth.users(id)`). Your signup route, middleware, and onboarding route all write to `user_profiles`. If `001_phase3_schema.sql` was ever run against your production DB, you now have two parallel, disconnected profile tables.

### Action
- [ ] Run this in the Supabase SQL editor to check if both exist:
  ```sql
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' AND table_name IN ('profiles', 'user_profiles');
  ```
- [ ] If both exist and `profiles` is empty/unused, drop it (`DROP TABLE IF EXISTS profiles CASCADE;`) to avoid future confusion. If anything *does* write to `profiles`, that's a second bug to track down separately.

---

## Issue 7 — Dead Code Cleanup (Not a Bug, Just Noise)

`app/api/auth/login/route.ts` exists but the login page calls `supabase.auth.signInWithPassword` directly on the client — this API route appears unused. Confirm nothing references `/api/auth/login`, then delete it to reduce confusion during future debugging.

---

## Testing Checklist (After Applying Fixes)

- [ ] Sign up with email/password → see accurate "check your inbox" message
- [ ] Click confirmation link in email → lands on `/dashboard` (or `/onboarding` if first time)
- [ ] Sign in with confirmed email/password → works, redirects to `/dashboard`
- [ ] Sign in with **unconfirmed** email/password → clear "check your inbox" message, not a generic error
- [ ] Click "Continue with Google" → Google consent screen appears
- [ ] Approve Google consent → redirected back through Supabase → `/auth/callback` → `/dashboard` or `/onboarding`
- [ ] Deliberately break a redirect URL (test in a throwaway branch) → confirm `/auth/auth-code-error` shows a helpful message instead of a 404

---

*Last updated: June 2026*
