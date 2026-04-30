'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';

type PlanId = 'premium_monthly' | 'premium_annual';

type RazorpayPaymentSuccess = {
  razorpay_subscription_id: string;
};

type RazorpayCheckoutOptions = {
  key: string | undefined;
  subscription_id: string;
  name: string;
  description: string;
  image: string;
  handler: (response: RazorpayPaymentSuccess) => void;
  prefill: {
    email?: string;
  };
  theme: {
    color: string;
  };
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);

  const requestedPlan = searchParams.get('plan');
  const planId: PlanId = requestedPlan === 'premium_annual' ? 'premium_annual' : 'premium_monthly';
  const planNames = {
    premium_monthly: 'Premium Monthly (₹99/month)',
    premium_annual: 'Premium Annual (₹999/year - Save 15%)',
  };

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    try {
      // Create Razorpay subscription
      const response = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_id: planId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create order');
      }

      const data = await response.json();

      // Open Razorpay modal
      if (window.Razorpay) {
        const razorpay = new window.Razorpay({
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          subscription_id: data.subscription_id,
          name: 'GTU AI Companion',
          description: `Subscribe to ${planNames[planId]}`,
          image: 'https://gtuaic.com/logo.png', // Update with your logo
          handler: onPaymentSuccess,
          prefill: {
            email: undefined, // Will be filled from user session
          },
          theme: {
            color: '#2563eb',
          },
        });

        razorpay.open();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const onPaymentSuccess = (response: RazorpayPaymentSuccess) => {
    // Payment successful - Razorpay webhook will handle subscription creation
    router.push(`/subscribe/success?subscription_id=${response.razorpay_subscription_id}`);
  };

  return (
    <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-[var(--shadow-lg)]">
        <h1 className="mb-2 text-3xl font-bold text-[var(--text-primary)]">Checkout</h1>
        <p className="mb-8 text-[var(--text-secondary)]">Complete your Premium subscription</p>

        <div className="mb-8 rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.1)] p-6">
          <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">Order Summary</h2>
          <div className="flex justify-between items-center mb-4">
            <span className="text-[var(--text-secondary)]">Plan:</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {planNames[planId]}
            </span>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <div className="flex justify-between items-center">
              <span className="text-[var(--text-secondary)]">Total:</span>
              <span className="text-2xl font-bold text-[var(--accent-blue)]">
                ₹{planId === 'premium_monthly' ? '99' : '999'}
              </span>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-[var(--text-tertiary)]">
            {planId === 'premium_annual' && '15% discount applied for annual billing'}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">What you get:</h3>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-green)]">✓</span>
              Unlimited chat messages
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-green)]">✓</span>
              Unlimited document uploads
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-green)]">✓</span>
              Advanced analytics
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-green)]">✓</span>
              24-hour priority support
            </li>
          </ul>
        </div>

        {error && (
          <div className="mb-6 rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] p-4">
            <p className="text-sm text-[var(--accent-red)]">{error}</p>
          </div>
        )}

        <button
          onClick={handleCheckout}
          disabled={loading || !razorpayReady}
          className={`mb-4 w-full rounded-[6px] px-4 py-3 font-semibold transition-colors ${
            loading || !razorpayReady
              ? 'cursor-not-allowed bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
              : 'bg-[var(--accent-blue)] text-white hover:brightness-110'
          }`}
        >
          {loading ? 'Processing...' : 'Continue to Payment'}
        </button>

        <button
          onClick={() => router.back()}
          className="w-full rounded-[6px] border border-[var(--border-subtle)] px-4 py-3 font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
        >
          Cancel
        </button>

        <p className="mt-6 text-center text-xs text-[var(--text-tertiary)]">
          Your payment is secured by Razorpay. We never store your card details.
        </p>

        <div className="text-center mt-6">
          <Link href="/pricing" className="text-sm font-medium text-[var(--accent-blue)] hover:brightness-110">
            Back to pricing
          </Link>
        </div>
      </div>

      {/* Razorpay Script */}
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayReady(true)}
      />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen px-4 py-12">
          <div className="mx-auto max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8">
            <p className="text-sm text-[var(--text-secondary)]">Loading checkout...</p>
          </div>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}

// Extend Window interface for Razorpay
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
  }
}
