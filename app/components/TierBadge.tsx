'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRazorpay } from '@/lib/useRazorpay';
import { Loader2 } from 'lucide-react';

export type TierType = 'free' | 'premium' | 'pro';

interface TierBadgeProps {
  tier: TierType;
  showUpgrade?: boolean;
  size?: 'sm' | 'md';
}

const TIER_CONFIG: Record<TierType, { label: string; className: string }> = {
  free: {
    label: 'Free',
    className: 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  },
  premium: {
    label: 'Premium',
    className: 'bg-[rgba(130,81,238,0.1)] text-[var(--color-primary)] border-[rgba(130,81,238,0.25)]',
  },
  pro: {
    label: 'Pro',
    className: 'bg-[rgba(130,81,238,0.15)] text-[var(--color-primary)] border-[rgba(130,81,238,0.35)]',
  },
};

export function TierBadge({ tier, showUpgrade = true, size = 'sm' }: TierBadgeProps) {
  const config = TIER_CONFIG[tier] || TIER_CONFIG.free;
  const { initiateCheckout, isLoading } = useRazorpay();

  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-[10px]'
    : 'px-2.5 py-1 text-xs';

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-md border font-semibold tracking-wider uppercase ${config.className} ${sizeClasses}`}
      >
        {config.label}
      </span>
      {showUpgrade && tier === 'free' && (
        <button
          onClick={() => initiateCheckout({ planId: 'premium_monthly' })}
          disabled={isLoading}
          className="text-[10px] font-medium text-[var(--accent-blue)] hover:underline disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 py-1 px-1.5 min-h-[32px] cursor-pointer"
        >
          {isLoading ? <Loader2 size={10} className="animate-spin" /> : 'Upgrade'}
        </button>
      )}
    </span>
  );
}

export default TierBadge;
