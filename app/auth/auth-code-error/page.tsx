import Link from "next/link";

export default function AuthCodeErrorPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-primary)]">
      <div className="w-full max-w-md text-center bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-8 rounded-2xl shadow-xl animate-in zoom-in duration-300">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Sign-in link expired or invalid</h1>
        <p className="text-[var(--text-secondary)] mb-6">
          This could happen if the link was already used, expired, or the sign-in was cancelled.
          Please try signing in again.
        </p>
        <Link
          href="/auth/login"
          className="inline-flex items-center justify-center w-full bg-[var(--accent-primary)] text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-[var(--accent-primary)]/20 transition-all hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
