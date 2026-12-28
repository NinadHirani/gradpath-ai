import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { waitForCheckoutStatus } from './payment-status';

export interface CheckoutOptions {
  planId?: 'premium_monthly' | 'premium_annual';
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function useRazorpay() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const loadRazorpayScript = useCallback(() => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }, []);

  const initiateCheckout = useCallback(
    async ({ planId = 'premium_monthly', onSuccess, onError }: CheckoutOptions = {}) => {
      try {
        setIsLoading(true);

        // 1. Load Razorpay script
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          throw new Error('Razorpay SDK failed to load');
        }

        // 2. Call our API to create the order/subscription
        const response = await fetch('/api/razorpay/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ plan_id: planId }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to initialize checkout');
        }

        // 3. Initialize Razorpay options
        const options = {
          key: data.keyId, // Key provided securely by our API
          order_id: data.orderId, // API returns orderId for one-time payments
          name: 'AI Academic Strategist',
          description: 'GradPath Pro pass (test only)',
          image: '/logo.png', // Fallback, update if you have a real logo path
          handler: async function () {
            const status = await waitForCheckoutStatus(data.orderId);
            if (status === 'active') {
              if (onSuccess) onSuccess();
              else router.refresh();
            } else {
              router.refresh();
              const message = status === 'pending'
                ? 'Your order is awaiting server confirmation. Do not pay again; check your account later.'
                : 'This order is not active. Check your account before trying again.';
              if (onError) onError(message);
              else alert(message);
            }
          },
          prefill: {
            // Can be left empty, or we could pass user's email if available
          },
          theme: {
            color: '#000000', // Editorial black
          },
        };

        const rzp = new (window as any).Razorpay(options);

        rzp.on('payment.failed', function (response: any) {
          console.error('[Razorpay] Payment failed');
          if (onError) {
            onError(response.error.description);
          }
        });

        rzp.open();
      } catch (error: any) {
        console.error('[Razorpay Checkout Error]', error);
        if (onError) {
          onError(error.message);
        } else {
          alert('Checkout failed: ' + error.message);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [loadRazorpayScript, router]
  );

  return { initiateCheckout, isLoading };
}
