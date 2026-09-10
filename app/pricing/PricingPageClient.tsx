"use client";

import React, { useState } from "react";
import Link from "next/link";
import PricingCard from "@/components/pricing/PricingCard";
import BillingToggle from "@/components/pricing/BillingToggle";
import { useRazorpay } from "@/lib/useRazorpay";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import ResponseTimePromise from "@/app/components/ResponseTimePromise";
import Testimonials from "@/app/components/Testimonials";
import StickyMobileCTA from "@/app/components/StickyMobileCTA";
import SiteFooter from "@/app/components/SiteFooter";
import "./pricing.css";

export default function PricingPageClient() {
  const [annual, setAnnual] = useState(false);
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
        { text: "5 chat messages/day", included: true },
        { text: "2 document uploads/day", included: true },
        { text: "1 roadmap generation/day", included: true },
        { text: "Basic SRS reviews", included: true },
        { text: "No career simulator", included: false },
        { text: "No PYQ Hub access", included: false },
      ],
    },
    {
      name: "Pro",
      subtitle: "For serious learners",
      price: { monthly: 99, annual: 75 },
      priceNote: annual ? "billed annually" : "billed monthly",
      originalPrice: annual ? 99 : null,
      featured: true,
      badge: "Most popular",
      cta: { label: "Upgrade to Pro", variant: "primary" as const },
      sectionLabel: "Daily limits",
      features: [
        { text: "Unlimited chat messages", included: true },
        { text: "20 document uploads/day", included: true },
        { text: "10 roadmap generations/day", included: true },
        { text: "Full SRS + spaced repetition", included: true },
        { text: "Career simulator access", included: true },
        { text: "PYQ Hub — all subjects", included: true },
      ],
    },
  ];

  const handleCtaClick = (planName: string) => {
    if (planName === "Pro") {
      initiateCheckout({
        planId: annual ? "premium_annual" : "premium_monthly",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="pricing-page max-w-6xl mx-auto px-4 w-full">
        <Breadcrumbs items={[{ label: "Pricing" }]} />

        <div className="pricing-hero text-center my-6 space-y-4">
          <h1 className="pricing-title text-3xl md:text-4xl font-bold">Simple, transparent pricing</h1>
          <p className="pricing-subtitle text-slate-600 dark:text-slate-400">
            Choose the plan that fits your learning journey
          </p>
          <div>
            <ResponseTimePromise />
          </div>
        </div>

        <BillingToggle annual={annual} onToggle={() => setAnnual(!annual)} />

        <div className="pricing-grid">
          {plans.map((plan) => (
            <PricingCard
              key={plan.name}
              plan={plan}
              annual={annual}
              onCtaClick={() => handleCtaClick(plan.name)}
              isLoading={plan.name === "Pro" ? isLoading : false}
            />
          ))}
        </div>

        <div className="text-center text-xs text-[var(--color-muted)] mt-4">
          By upgrading, you agree to our{" "}
          <Link href="/privacy-policy" className="underline text-[var(--color-body)] hover:text-[var(--color-primary)] transition-colors">
            Privacy Policy
          </Link>.
        </div>

        {/* Testimonials */}
        <Testimonials />

        {/* FAQ Section */}
        <section className="pricing-faq">
          <h2 className="pricing-faq-title">Frequently Asked Questions</h2>

          <div className="pricing-faq-list">
            {[
              {
                q: "Can I cancel my subscription anytime?",
                a: "Yes, you can cancel your Premium subscription anytime. No questions asked.",
              },
              {
                q: "What happens if I downgrade?",
                a: "Your remaining balance will be credited to your Free tier. Daily limits reset the next day.",
              },
              {
                q: "Do you offer refunds?",
                a: "If you're not satisfied within 7 days, we offer a full refund. No hassle.",
              },
              {
                q: "Is there a student discount?",
                a: "Yes! Show your college ID and get 30% off annually. Contact: support@gradpath.ai",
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
