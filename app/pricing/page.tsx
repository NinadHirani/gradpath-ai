"use client";
import React, { useState } from "react";
import Link from "next/link";
import PricingCard from "@/components/pricing/PricingCard";
import BillingToggle from "@/components/pricing/BillingToggle";
import { useRazorpay } from "@/lib/useRazorpay";
import "./pricing.css";

export default function PricingPage() {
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
      price: { monthly: 299, annual: 254 },
      priceNote: annual ? "billed annually · save 15%" : "billed monthly",
      originalPrice: annual ? 299 : null,
      featured: true,
      badge: "Most popular",
      cta: { label: "Get started", variant: "primary" as const },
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
    {
      name: "Pro (Institute)",
      subtitle: "For education institutions",
      price: null, // custom pricing
      priceDisplay: "₹500–1000",
      priceNote: "per student/year · bulk pricing",
      cta: { label: "Contact sales", variant: "outline" as const },
      sectionLabel: "Includes everything in Pro, plus",
      features: [
        { text: "Unlimited students enrolled", included: true },
        { text: "Unlimited teachers", included: true },
        { text: "Unlimited classes", included: true },
        { text: "Batch analytics dashboard", included: true },
        { text: "Custom syllabus upload", included: true },
        { text: "Priority support", included: true },
      ],
    },
  ];

  const handleCtaClick = (planName: string) => {
    if (planName === "Pro") {
      initiateCheckout({
        planId: annual ? "premium_annual" : "premium_monthly",
      });
    } else if (planName === "Pro (Institute)") {
      window.location.href = "mailto:support@gradepath.ai";
    }
  };

  return (
    <div className="pricing-page">
      <div className="pricing-hero">
        <h1 className="pricing-title">Simple, transparent pricing</h1>
        <p className="pricing-subtitle">
          Choose the plan that fits your learning journey
        </p>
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
              a: "Yes! Show your college ID and get 30% off annually. Contact: support@gradepath.ai",
            },
          ].map((faq, i) => (
            <div key={i} className="pricing-faq-item">
              <h3>{faq.q}</h3>
              <p>{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Back to Dashboard */}
      <div className="pricing-back">
        <Link href="/">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
