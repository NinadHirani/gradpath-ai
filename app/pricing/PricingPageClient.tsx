"use client";

import React from "react";
import Link from "next/link";
import PricingCard from "@/components/pricing/PricingCard";
import { MONTHLY_PASS, formatOfferPrice } from "@/lib/payment-catalog";
import { DAILY_LIMITS, SANDBOX_LIMITS } from "@/lib/quota-policy";
import { useRazorpay } from "@/lib/useRazorpay";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";
import "./pricing.css";

export default function PricingPageClient() {
  const testCheckout = process.env.NEXT_PUBLIC_GRADPATH_TEST_CHECKOUT === "true";
  const { initiateCheckout, isLoading } = useRazorpay();

  const plans = [
    {
      name: "Free",
      subtitle: "For trying out",
      price: { monthly: 0, annual: 0 },
      priceNote: "always free",
      cta: { label: "Current plan", variant: "ghost" as const },
      sectionLabel: "Daily limits",
      features: [
        { text: `${DAILY_LIMITS.chat_messages} chat attempts/day`, included: true },
        { text: `${DAILY_LIMITS.documents_uploaded} document attempts/day`, included: true },
        { text: `${DAILY_LIMITS.roadmaps_generated} roadmap attempt/day`, included: true },
        { text: "Basic SRS reviews", included: true },
        { text: `${DAILY_LIMITS.study_plans_generated} study plan attempt/day`, included: true },
        { text: `${DAILY_LIMITS.topic_notes_generated} study resource attempts/day`, included: true },
      ],
    },
    {
      name: "Pro",
      subtitle: "For serious learners",
      price: null,
      priceDisplay: formatOfferPrice(MONTHLY_PASS.amountPaise),
      priceNote: `One payment · ${MONTHLY_PASS.durationDays} days · No auto-renewal`,
      featured: true,
      badge: "Most popular",
      cta: testCheckout
        ? { label: "Test checkout", variant: "primary" as const }
        : { label: "Checkout coming soon", variant: "ghost" as const },
      sectionLabel: "Daily limits",
      features: [
        { text: `${SANDBOX_LIMITS.chat_messages} chat attempts/day`, included: true },
        { text: `${SANDBOX_LIMITS.documents_uploaded} document attempts/day`, included: true },
        { text: `${SANDBOX_LIMITS.roadmaps_generated} roadmap attempts/day`, included: true },
        { text: "Full SRS + spaced repetition", included: true },
        { text: `${SANDBOX_LIMITS.study_plans_generated} study plan attempts/day`, included: true },
        { text: `${SANDBOX_LIMITS.topic_notes_generated} study resource attempts/day`, included: true },
      ],
    },
  ];

  const handleCtaClick = (planName: string) => {
    if (planName === "Pro" && testCheckout) {
      initiateCheckout({
        planId: MONTHLY_PASS.id,
      });
    }
  };

  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-between bg-[var(--color-canvas)]">
      <main className="page-container-grid w-full">
        <Breadcrumbs items={[{ label: "Pricing" }]} />

        <div className="pricing-hero text-center my-6 space-y-4">
          <h1 className="pricing-title text-3xl md:text-4xl font-sans font-bold text-[var(--color-ink)] tracking-tight">
            Simple, Transparent Academic Plans
          </h1>
          <p className="pricing-subtitle text-[var(--color-body)] max-w-md mx-auto">
            Test-mode budgets reset at midnight UTC. Valid generation attempts count even if the provider later fails. Live checkout is not available.
          </p>
          <div className="pt-2 flex justify-center">
            <ResponseTimePromise />
          </div>
        </div>

        <p className="text-center text-sm text-[var(--color-muted)] mb-4" role="status">
          {testCheckout ? "Sandbox only. No real charges." : "New paid purchases are temporarily unavailable."}
        </p>

        <div className="pricing-grid">
          {plans.map((plan) => (
            <PricingCard
              key={plan.name}
              plan={plan}
              annual={false}
              onCtaClick={() => handleCtaClick(plan.name)}
              isLoading={plan.name === "Pro" ? isLoading : false}
            />
          ))}
        </div>

        <div className="text-center text-xs text-[var(--color-muted)] mt-6">
          By upgrading, you agree to our{" "}
          <Link href="/terms" className="underline text-[var(--color-body)] hover:text-[var(--color-primary)] transition-colors">
            Terms & Conditions
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className="underline text-[var(--color-body)] hover:text-[var(--color-primary)] transition-colors">
            Privacy Policy
          </Link>.
        </div>

        {/* FAQ Section */}
        <section className="pricing-faq">
          <h2 className="pricing-faq-title">Frequently Asked Questions</h2>

          <div className="pricing-faq-list">
            {[
              {
                q: "Will the Pro pass auto-renew?",
                a: "No. The planned 30-day pass is a single payment. Existing subscriptions are unaffected.",
              },
              {
                q: "What happens if I downgrade?",
                a: "Your account remains available on the Free plan when your paid access ends.",
              },
              {
                q: "Do you offer refunds?",
                a: "If you're not satisfied within 7 days, we offer a full refund. No hassle.",
              },
              {
                q: "Can I buy an annual plan?",
                a: "New annual purchases are temporarily unavailable. Existing purchases are unaffected.",
              },
            ].map((faq, i) => (
              <div key={i} className="pricing-faq-item">
                <h3>{faq.q}</h3>
                <p>{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Back to Home */}
        <div className="pricing-back mb-12">
          <Link href="/">
            ← Back to Home
          </Link>
        </div>
      </main>

      <StickyMobileCTA />
      <SiteFooter />
    </div>
  );
}
