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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-8">
        {/* Header */}
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Checkout</h1>
        <p className="text-gray-600 mb-8">Complete your Premium subscription</p>

        {/* Plan Details */}
        <div className="bg-blue-50 rounded-lg p-6 mb-8 border border-blue-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
          <div className="flex justify-between items-center mb-4">
            <span className="text-gray-700">Plan:</span>
            <span className="font-semibold text-gray-900">
              {planNames[planId]}
            </span>
          </div>

          <div className="border-t border-blue-200 pt-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-700">Total:</span>
              <span className="text-2xl font-bold text-blue-600">
                ₹{planId === 'premium_monthly' ? '99' : '999'}
              </span>
            </div>
          </div>

          <p className="text-xs text-gray-500 mt-4 text-center">
            {planId === 'premium_annual' && '15% discount applied for annual billing'}
          </p>
        </div>

        {/* Features */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">What you get:</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-center">
              <span className="text-green-500 mr-2">✓</span>
              Unlimited chat messages
            </li>
            <li className="flex items-center">
              <span className="text-green-500 mr-2">✓</span>
              Unlimited document uploads
            </li>
            <li className="flex items-center">
              <span className="text-green-500 mr-2">✓</span>
              Advanced analytics
            </li>
            <li className="flex items-center">
              <span className="text-green-500 mr-2">✓</span>
              24-hour priority support
            </li>
          </ul>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Checkout Button */}
        <button
          onClick={handleCheckout}
          disabled={loading || !razorpayReady}
          className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors mb-4 ${
            loading || !razorpayReady
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {loading ? 'Processing...' : 'Continue to Payment'}
        </button>

        <button
          onClick={() => router.back()}
          className="w-full py-3 px-4 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          Cancel
        </button>

        {/* Security Notice */}
        <p className="text-xs text-gray-500 text-center mt-6">
          🔒 Your payment is secured by Razorpay. We never store your card details.
        </p>

        {/* Back to Pricing */}
        <div className="text-center mt-6">
          <Link href="/pricing" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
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
