'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { waitForCheckoutStatus } from '@/lib/payment-status';

// Type definitions for Razorpay checkout options
interface RazorpayOptions {
  key: string;
  amount: string;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: any) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  method?: {
    upi?: boolean;
    netbanking?: boolean;
    card?: boolean;
    wallet?: boolean;
  };
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadScript = (src: string) => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => {
      resolve(true);
    };
    script.onerror = () => {
      resolve(false);
    };
    document.body.appendChild(script);
  });
};

interface UpiPaymentButtonProps {
  planId: 'premium_monthly' | 'premium_annual';
  label?: string;
  userEmail?: string;
  isPro?: boolean;
}

export function UpiPaymentButton({ planId, label = 'Upgrade via UPI', userEmail, isPro }: UpiPaymentButtonProps) {
  const [loading, setLoading] = useState(false);

  const displayRazorpay = async () => {
    setLoading(true);
    try {
      const res = await loadScript('https://checkout.razorpay.com/v1/checkout.js');

      if (!res) {
        toast.error('Razorpay SDK failed to load. Are you online?');
        setLoading(false);
        return;
      }

      // 1. Create Order via our API
      const result = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_id: planId }),
      });

      if (!result.ok) {
        const err = await result.json();
        throw new Error(err.error || 'Failed to create order');
      }

      const data = await result.json();

      // 2. Initialize Razorpay Checkout
      const options: RazorpayOptions = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'AI Academic Strategist',
        description: 'GradPath Pro pass (test only)',
        order_id: data.orderId,
        // The handler is called when payment succeeds on the frontend
        // However, our source of truth is the webhook + Supabase Realtime!
        handler: async function () {
          toast.info('Checkout submitted. Waiting for server confirmation...');
          const status = await waitForCheckoutStatus(data.orderId);
          if (status === 'active') toast.success('Test purchase confirmed.');
          else if (status === 'pending') toast.info('Awaiting confirmation. Do not pay again; check your account later.');
          else toast.info('This order is not active. Check your account before trying again.');
        },
        prefill: {
          email: userEmail || '',
        },
        theme: {
          color: '#000000', // Black, matches premium UI
        },
        // We can hint the checkout to prefer UPI if possible
        method: {
          upi: true,
          netbanking: false,
          card: false,
          wallet: false,
        }
      };

      const paymentObject = new window.Razorpay(options);
      
      paymentObject.on('payment.failed', function (response: any) {
        toast.error('Payment failed: ' + response.error.description);
      });
      
      paymentObject.open();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Something went wrong during checkout.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={displayRazorpay}
      disabled={loading || isPro}
      className="inline-flex items-center justify-center rounded-md bg-zinc-900 text-zinc-50 px-4 py-2 text-sm font-medium hover:bg-zinc-900/90 disabled:opacity-50 disabled:pointer-events-none transition-colors"
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          Processing...
        </span>
      ) : isPro ? (
        'Already Pro'
      ) : (
        label
      )}
    </button>
  );
}
