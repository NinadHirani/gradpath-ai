"use client";
import React from "react";

type Feature = { text: string; included: boolean };
type Plan = {
  name: string;
  subtitle: string;
  price?: { monthly: number; annual: number } | null;
  priceDisplay?: string;
  priceNote: string;
  originalPrice?: number | null;
  featured?: boolean;
  badge?: string;
  cta: { label: string; variant: "ghost" | "primary" | "outline" };
  sectionLabel: string;
  features: Feature[];
};

export default function PricingCard({
  plan,
  annual,
  onCtaClick,
  isLoading = false,
}: {
  plan: Plan;
  annual: boolean;
  onCtaClick?: () => void;
  isLoading?: boolean;
}) {
  const displayPrice =
    plan.priceDisplay ??
    (plan.price
      ? `₹${annual ? plan.price.annual : plan.price.monthly}`
      : null);

  return (
    <div className={`pricing-card ${plan.featured ? "featured" : ""}`}>
      {plan.badge && <div className="plan-badge">{plan.badge}</div>}

      <div className="plan-header">
        <div className="plan-name">{plan.name}</div>
        <div className="plan-subtitle">{plan.subtitle}</div>
      </div>

      <div className="plan-price-block">
        <div className="price-row">
          <span className="price-main">{displayPrice}</span>
          {plan.originalPrice && (
            <span className="price-original">₹{plan.originalPrice}</span>
          )}
          {plan.price !== null && plan.price !== undefined && (
            <span className="price-per">/month</span>
          )}
        </div>
        <div className="price-note">{plan.priceNote}</div>
      </div>

      <div className="card-divider" />

      <div className="section-label">{plan.sectionLabel}</div>

      <ul className="feature-list">
        {plan.features.map((f, i) => (
          <li key={i} className={f.included ? "" : "dim"}>
            <i
              className={`ti ${f.included ? "ti-check" : "ti-minus"}`}
              aria-hidden="true"
            />
            {f.text}
          </li>
        ))}
      </ul>

      {plan.cta.variant === "ghost" ? (
        <button className={`plan-cta cta-${plan.cta.variant}`} disabled>
          {plan.cta.label}
        </button>
      ) : (
        <button
          onClick={onCtaClick}
          className={`plan-cta cta-${plan.cta.variant} flex items-center justify-center gap-2`}
          disabled={isLoading}
        >
          {isLoading ? (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin block"></span>
          ) : (
            plan.cta.label
          )}
        </button>
      )}
    </div>
  );
}
