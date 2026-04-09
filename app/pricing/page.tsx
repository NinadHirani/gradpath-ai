'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  const plans = [
    {
      name: 'Free',
      description: 'For trying out',
      price: 0,
      cycle: 'monthly',
      limits: [
        { label: 'Chat messages/day', value: '5' },
        { label: 'Document uploads/day', value: '2' },
        { label: 'Roadmap generations/day', value: '1' },
        { label: 'SRS reviews', value: 'Unlimited' },
      ],
      features: [
        'Basic profile',
        'Weak area tracking',
        'SRS access',
      ],
      cta: 'Current Plan',
      ctaDisabled: true,
      highlighted: false,
    },
    {
      name: 'Premium',
      description: 'For serious learners',
      price: billingCycle === 'monthly' ? 99 : 999,
      cycle: billingCycle,
      discount: billingCycle === 'annual' ? '15% off' : null,
      limits: [
        { label: 'Chat messages/day', value: '∞ Unlimited' },
        { label: 'Document uploads/day', value: '∞ Unlimited' },
        { label: 'Roadmap generations/day', value: '∞ Unlimited' },
        { label: 'SRS reviews', value: 'Unlimited' },
      ],
      features: [
        'All Free features',
        'Advanced analytics',
        'Weak area trends',
        'Study velocity tracking',
        'PDF export',
        'Priority support (24h)',
      ],
      cta: 'Subscribe Now',
      ctaDisabled: false,
      highlighted: true,
    },
    {
      name: 'Pro (Institute)',
      description: 'For education institutions',
      price: null,
      cycle: 'yearly',
      monthly: '₹500-1000 per student/year',
      limits: [
        { label: 'Students enrolled', value: 'Unlimited' },
        { label: 'Teachers', value: 'Unlimited' },
        { label: 'Classes', value: 'Unlimited' },
        { label: 'Batch analytics', value: '✓ Yes' },
      ],
      features: [
        'All Premium features for each student',
        'Teacher dashboard',
        'Class management',
        'Batch curriculum upload',
        'Weakness pattern analytics',
        'Student progress tracking',
        'Custom branding (optional)',
        'Dedicated support',
      ],
      cta: 'Contact Sales',
      ctaDisabled: false,
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Simple, Transparent Pricing</h1>
          <p className="text-xl text-gray-600 mb-8">
            Choose the plan that fits your learning journey
          </p>

          {/* Billing Toggle */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <span className={`text-sm font-medium ${billingCycle === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                billingCycle === 'annual' ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  billingCycle === 'annual' ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm font-medium ${billingCycle === 'annual' ? 'text-gray-900' : 'text-gray-500'}`}>
              Annual
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Save 15%</span>
            </span>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-6">
          {plans.map((plan, idx) => (
            <div
              key={idx}
              className={`relative rounded-2xl transition-all duration-300 ${
                plan.highlighted
                  ? 'md:scale-105 ring-2 ring-blue-600 shadow-2xl bg-white'
                  : 'bg-white shadow-lg hover:shadow-xl'
              }`}
            >
              {/* Badge */}
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </span>
                </div>
              )}

              {plan.discount && (
                <div className="absolute top-4 right-4">
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-semibold">
                    {plan.discount}
                  </span>
                </div>
              )}

              <div className="p-8">
                {/* Plan Name & Description */}
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <p className="text-gray-500 text-sm mb-6">{plan.description}</p>

                {/* Price */}
                <div className="mb-6">
                  {plan.price !== null ? (
                    <div>
                      <span className="text-5xl font-bold text-gray-900">₹{plan.price}</span>
                      <span className="text-gray-500 ml-2">/{plan.cycle === 'monthly' ? 'month' : 'year'}</span>
                    </div>
                  ) : (
                    <div>
                      <p className="text-lg font-semibold text-gray-900">{plan.monthly}</p>
                      <p className="text-sm text-gray-500">(Bulk pricing for institutions)</p>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                {plan.cta === 'Subscribe Now' ? (
                  <Link href="/subscribe" className="w-full">
                    <button
                      disabled={plan.ctaDisabled}
                      className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors mb-8 ${
                        plan.highlighted
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                      } ${plan.ctaDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {plan.cta}
                    </button>
                  </Link>
                ) : plan.cta === 'Contact Sales' ? (
                  <a href="mailto:contact@gtuaic.com" className="w-full">
                    <button
                      disabled={plan.ctaDisabled}
                      className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors mb-8 ${
                        plan.highlighted
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                      } ${plan.ctaDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {plan.cta}
                    </button>
                  </a>
                ) : (
                  <button
                    disabled={plan.ctaDisabled}
                    className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors mb-8 ${
                      plan.highlighted
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    } ${plan.ctaDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {plan.cta}
                  </button>
                )}

                {/* Divider */}
                <div className="border-t border-gray-200 my-6" />

                {/* Limits */}
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Daily Limits</h4>
                  <ul className="space-y-3">
                    {plan.limits.map((limit, i) => (
                      <li key={i} className="text-sm text-gray-600 flex justify-between">
                        <span>{limit.label}</span>
                        <span className="font-semibold text-gray-900">{limit.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Features */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Features</h4>
                  <ul className="space-y-3">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-center text-sm text-gray-600">
                        <Check className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">Frequently Asked Questions</h2>

          <div className="space-y-6">
            {[
              {
                q: 'Can I cancel my subscription anytime?',
                a: 'Yes, you can cancel your Premium subscription anytime. No questions asked.',
              },
              {
                q: 'What happens if I downgrade?',
                a: 'Your remaining balance will be credited to your Free tier. Daily limits reset the next day.',
              },
              {
                q: 'Do you offer refunds?',
                a: 'If you\'re not satisfied within 7 days, we offer a full refund. No hassle.',
              },
              {
                q: 'Is there a student discount?',
                a: 'Yes! Show your college ID and get 30% off annually. Contact: contact@gtuaic.com',
              },
            ].map((faq, i) => (
              <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{faq.q}</h3>
                <p className="text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Back to Dashboard */}
        <div className="mt-12 text-center">
          <Link href="/">
            <button className="text-blue-600 hover:text-blue-700 font-semibold">
              ← Back to Dashboard
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
