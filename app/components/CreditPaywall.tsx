'use client';

import React from 'react';
import { DAILY_LIMITS, SANDBOX_LIMITS } from '@/lib/quota-policy';
import { useRazorpay } from '@/lib/useRazorpay';
import { Loader2 } from 'lucide-react';

interface CreditPaywallProps {
  featureType?: 'chat' | 'document' | 'roadmap';
  reason?: string;
  onClose?: () => void;
  isOpen?: boolean;
}

export function CreditPaywall({
  featureType = 'chat',
  reason,
  onClose,
  isOpen = true,
}: CreditPaywallProps) {
  const { initiateCheckout, isLoading } = useRazorpay();
  const testCheckout = process.env.NEXT_PUBLIC_GRADPATH_TEST_CHECKOUT === 'true';

  if (!isOpen) return null;

  const featureNames = {
    chat: 'chat messages',
    document: 'document uploads',
    roadmap: 'roadmaps',
  };

  const featureName = featureNames[featureType] || 'features';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md animate-in fade-in zoom-in-95 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 shadow-xl">
        <div className="text-center mb-6">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[10px] bg-[rgba(16,163,249,0.14)]">
            <svg
              className="h-6 w-6 text-[var(--accent-blue)]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Daily Limit Reached</h2>
        </div>

        <p className="mb-8 text-center leading-relaxed text-[var(--text-secondary)]">
          {reason ||
            `You've used your daily limit of ${featureName}. Daily allowances reset at midnight UTC.`}
        </p>

        <div className="mb-8 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
          <p className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Free daily attempt limits:</p>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-blue)]">•</span>
              {DAILY_LIMITS.chat_messages} chat attempts/day
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-blue)]">•</span>
              {DAILY_LIMITS.documents_uploaded} document attempts/day
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-[var(--accent-blue)]">•</span>
              {DAILY_LIMITS.roadmaps_generated} roadmap attempt/day
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => initiateCheckout({ planId: 'premium_monthly' })}
            disabled={isLoading || !testCheckout}
            className="w-full rounded-[6px] bg-[var(--accent-blue)] py-3 font-semibold text-white transition-colors duration-200 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Redirecting to Checkout...</span>
              </>
            ) : (
              testCheckout ? 'Test checkout' : 'Checkout coming soon'
            )}
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-[6px] border border-[var(--border-subtle)] py-3 font-semibold text-[var(--text-secondary)] transition-colors duration-200 hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
          >
            Maybe Later
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--text-tertiary)]">
          Test pass: {SANDBOX_LIMITS.chat_messages} chat attempts/day; live checkout not available.
        </p>
      </div>
    </div>
  );
}

export default CreditPaywall;
