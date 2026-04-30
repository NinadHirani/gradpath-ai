'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';

function SubscribeSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const subscriptionId = searchParams.get('subscription_id');

  useEffect(() => {
    if (!subscriptionId) return;

    const timer = setTimeout(() => {
      router.push('/');
    }, 3000);

    return () => clearTimeout(timer);
  }, [subscriptionId, router]);

  if (!subscriptionId) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <p className="text-[var(--text-secondary)]">Subscription details were not found.</p>
          <Link href="/pricing" className="mt-4 inline-block font-medium text-[var(--accent-blue)]">
            Back to pricing
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-[var(--shadow-lg)]">
        <div className="text-center mb-6">
          <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-[var(--accent-green)]" />
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Payment Successful!</h1>
        </div>

        <div className="mb-8 rounded-[10px] border border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.1)] p-6 text-center">
          <p className="mb-4 text-[var(--text-secondary)]">
            Your Premium subscription is now active. Welcome to unlimited learning!
          </p>
          <p className="text-sm font-semibold text-[var(--accent-green)]">
            Subscription ID: {subscriptionId}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">What&apos;s Next?</h3>
          <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
            <li className="flex items-start">
              <span className="mr-3 font-bold text-[var(--accent-green)]">✓</span>
              <span>Unlimited chat messages - Ask anything anytime</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 font-bold text-[var(--accent-green)]">✓</span>
              <span>Unlimited document uploads - Upload all PDFs you need</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 font-bold text-[var(--accent-green)]">✓</span>
              <span>Advanced analytics - Track your progress in detail</span>
            </li>
            <li className="flex items-start">
              <span className="mr-3 font-bold text-[var(--accent-green)]">✓</span>
              <span>Priority support - Get help within 24 hours</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <Link href="/" className="w-full block">
            <button className="w-full rounded-[6px] bg-[var(--accent-blue)] px-4 py-3 font-semibold text-white transition-colors hover:brightness-110">
              Go to Dashboard
            </button>
          </Link>

          <Link href="/dashboard" className="w-full block">
            <button className="w-full rounded-[6px] border border-[var(--border-subtle)] px-4 py-3 font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]">
              View Analytics
            </button>
          </Link>
        </div>

        <p className="mt-8 text-center text-xs text-[var(--text-tertiary)]">
          A confirmation email has been sent to your registered email address.
        </p>

        <p className="mt-4 text-center text-xs text-[var(--text-tertiary)]">
          Need to cancel? You can anytime from your account settings. No questions asked.
        </p>
      </div>
    </div>
  );
}

export default function SubscribeSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-[var(--accent-green)]"></div>
            <p className="text-[var(--text-secondary)]">Processing your subscription...</p>
          </div>
        </div>
      }
    >
      <SubscribeSuccessContent />
    </Suspense>
  );
}
