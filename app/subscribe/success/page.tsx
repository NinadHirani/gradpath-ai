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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600">Subscription details were not found.</p>
          <Link href="/pricing" className="mt-4 inline-block text-green-700 font-medium">
            Back to pricing
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-8">
        {/* Success Icon */}
        <div className="text-center mb-6">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900">Payment Successful!</h1>
        </div>

        {/* Confirmation Message */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8 text-center">
          <p className="text-gray-700 mb-4">
            Your Premium subscription is now active. Welcome to unlimited learning!
          </p>
          <p className="text-sm text-green-700 font-semibold">
            Subscription ID: {subscriptionId}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">What&apos;s Next?</h3>
          <ul className="space-y-3 text-sm text-gray-700">
            <li className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span>Unlimited chat messages - Ask anything anytime</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span>Unlimited document uploads - Upload all PDFs you need</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span>Advanced analytics - Track your progress in detail</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span>Priority support - Get help within 24 hours</span>
            </li>
          </ul>
        </div>

        {/* Buttons */}
        <div className="space-y-3">
          <Link href="/" className="w-full block">
            <button className="w-full py-3 px-4 rounded-lg font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors">
              Go to Dashboard
            </button>
          </Link>

          <Link href="/dashboard" className="w-full block">
            <button className="w-full py-3 px-4 rounded-lg font-semibold bg-gray-100 text-gray-900 hover:bg-gray-200 transition-colors">
              View Analytics
            </button>
          </Link>
        </div>

        {/* Email Confirmation */}
        <p className="text-xs text-gray-500 text-center mt-8">
          A confirmation email has been sent to your registered email address.
        </p>

        {/* Unsubscribe Info */}
        <p className="text-xs text-gray-500 text-center mt-4">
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
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing your subscription...</p>
          </div>
        </div>
      }
    >
      <SubscribeSuccessContent />
    </Suspense>
  );
}
