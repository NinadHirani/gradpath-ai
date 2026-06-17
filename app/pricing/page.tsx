'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRazorpay } from '@/lib/useRazorpay';
import { Loader2 } from 'lucide-react';

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const { initiateCheckout, isLoading } = useRazorpay();

  const plans = [
    {
      name: 'Free',
      description: 'For trying out',
      price: 0,
      cycle: 'monthly' as const,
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
      cycle: 'yearly' as const,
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
    <main className="pricing-page">
      {/* Header */}
      <section className="pricing-header">
        <div className="about-hero-glow" />
        <h1 className="pricing-title">Simple, Transparent Pricing</h1>
        <p className="pricing-subtitle">Choose the plan that fits your learning journey</p>

        {/* Billing Toggle */}
        <div className="pricing-toggle">
          <span className={`pricing-toggle-label ${billingCycle === 'monthly' ? 'active' : ''}`}>
            Monthly
          </span>
          <button
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
            className="pricing-toggle-switch"
            aria-label="Toggle billing cycle"
          >
            <span className={`pricing-toggle-knob ${billingCycle === 'annual' ? 'annual' : ''}`} />
          </button>
          <span className={`pricing-toggle-label ${billingCycle === 'annual' ? 'active' : ''}`}>
            Annual
            <span className="pricing-save-badge">Save 15%</span>
          </span>
        </div>
      </section>

      {/* Pricing Cards */}
      <div className="pricing-cards">
        {plans.map((plan, idx) => (
          <div
            key={idx}
            className={`pricing-card card-premium ${plan.highlighted ? 'pricing-card-highlighted' : ''}`}
          >
            {/* Badge */}
            {plan.highlighted && (
              <div className="pricing-popular-badge">
                <span>Most Popular</span>
              </div>
            )}

            {plan.discount && (
              <div className="pricing-discount-badge">
                <span>{plan.discount}</span>
              </div>
            )}

            <div className="pricing-card-body">
              <h3 className="pricing-plan-name">{plan.name}</h3>
              <p className="pricing-plan-desc">{plan.description}</p>

              {/* Price */}
              <div className="pricing-price">
                {plan.price !== null ? (
                  <>
                    <span className="pricing-amount">₹{plan.price}</span>
                    <span className="pricing-period">/{plan.cycle === 'monthly' ? 'month' : 'year'}</span>
                  </>
                ) : (
                  <>
                    <span className="pricing-custom">{plan.monthly}</span>
                    <span className="pricing-custom-sub">(Bulk pricing for institutions)</span>
                  </>
                )}
              </div>

              {/* CTA Button */}
              {plan.cta === 'Subscribe Now' ? (
                <button
                  disabled={plan.ctaDisabled || isLoading}
                  onClick={() => initiateCheckout({ planId: billingCycle === 'monthly' ? 'premium_monthly' : 'premium_annual' })}
                  className={`pricing-cta-btn ${plan.highlighted ? 'btn-premium' : 'pricing-cta-secondary'} ${plan.ctaDisabled || isLoading ? 'pricing-cta-disabled opacity-50 cursor-not-allowed' : ''} flex items-center justify-center gap-2`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    plan.cta
                  )}
                </button>
              ) : plan.cta === 'Contact Sales' ? (
                <a href="mailto:support@gradepath.ai" className="pricing-cta-link">
                  <button className="pricing-cta-btn pricing-cta-secondary">
                    {plan.cta}
                  </button>
                </a>
              ) : (
                <button
                  disabled={plan.ctaDisabled}
                  className={`pricing-cta-btn pricing-cta-secondary ${plan.ctaDisabled ? 'pricing-cta-disabled' : ''}`}
                >
                  {plan.cta}
                </button>
              )}

              <div className="pricing-divider" />

              {/* Limits */}
              <div className="pricing-limits">
                <h4>Daily Limits</h4>
                <ul>
                  {plan.limits.map((limit, i) => (
                    <li key={i}>
                      <span>{limit.label}</span>
                      <span className="pricing-limit-value">{limit.value}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Features */}
              <div className="pricing-features">
                <h4>Features</h4>
                <ul>
                  {plan.features.map((feature, i) => (
                    <li key={i}>
                      <span className="pricing-check">✓</span>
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
      <section className="pricing-faq">
        <h2 className="pricing-faq-title">Frequently Asked Questions</h2>

        <div className="pricing-faq-list">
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
              a: "If you're not satisfied within 7 days, we offer a full refund. No hassle.",
            },
            {
              q: 'Is there a student discount?',
              a: 'Yes! Show your college ID and get 30% off annually. Contact: support@gradepath.ai',
            },
          ].map((faq, i) => (
            <div key={i} className="pricing-faq-item card-premium">
              <h3>{faq.q}</h3>
              <p>{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Back to Dashboard */}
      <div className="pricing-back">
        <Link href="/" className="about-cta-secondary">
          ← Back to Dashboard
        </Link>
      </div>
    </main>
  );
}
