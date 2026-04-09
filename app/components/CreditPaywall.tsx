'use client';

import React from 'react';
import Link from 'next/link';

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
  if (!isOpen) return null;

  const featureNames = {
    chat: 'chat messages',
    document: 'document uploads',
    roadmap: 'roadmaps',
  };

  const featureName = featureNames[featureType] || 'features';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 mb-4">
            <svg
              className="w-6 h-6 text-blue-600"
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
          <h2 className="text-2xl font-bold text-gray-900">Daily Limit Reached</h2>
        </div>

        {/* Message */}
        <p className="text-gray-600 text-center mb-8 leading-relaxed">
          {reason ||
            `You've used your daily limit of ${featureName}. Upgrade to Premium for unlimited access.`}
        </p>

        {/* Free Tier Features */}
        <div className="bg-gray-50 rounded-lg p-4 mb-8">
          <p className="text-sm font-semibold text-gray-700 mb-3">Your Free Tier Limits:</p>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-center">
              <span className="text-blue-600 mr-2">•</span>
              5 chat messages/day
            </li>
            <li className="flex items-center">
              <span className="text-blue-600 mr-2">•</span>
              2 document uploads/day
            </li>
            <li className="flex items-center">
              <span className="text-blue-600 mr-2">•</span>
              1 roadmap/day
            </li>
          </ul>
        </div>

        {/* Buttons */}
        <div className="space-y-3">
          <Link href="/pricing" className="block">
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors duration-200">
              Upgrade to Premium ✨
            </button>
          </Link>
          <button
            onClick={onClose}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 rounded-lg transition-colors duration-200"
          >
            Maybe Later
          </button>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-500 text-center mt-6">
          Premium: <span className="font-semibold">₹99/month</span> for unlimited everything
        </p>
      </div>
    </div>
  );
}

export default CreditPaywall;
