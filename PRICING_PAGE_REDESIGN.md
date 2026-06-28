# GradPath AI — Pricing Page Redesign Spec

## What changes and why

The current pricing page has a light/mixed-theme card layout that clashes with the dark home page. This spec makes it **fully consistent** with the home page: same dark background (`#0f0f11`), same card glassmorphism style, same purple accent (`#7c6ff7`), same sidebar, same header.

The reference design (Image 1) is adapted — 3-column layout kept, toggle kept, but content/pricing is from your existing page (Free / Pro / Pro Institute).

---

## Page structure

```
/pricing
├── Page header (same as all pages — sidebar + top bar, unchanged)
├── Hero text  ("Simple, transparent pricing")
├── Billing toggle  (Monthly ↔ Annual, saves 15%)
└── 3-column card grid
    ├── Free
    ├── Pro  ← featured / highlighted
    └── Pro (Institute)
```

---

## Component: pricing page wrapper

**File:** `app/pricing/page.tsx` (or wherever your current pricing route lives)

```tsx
"use client";
import { useState } from "react";
import PricingCard from "@/components/pricing/PricingCard";
import BillingToggle from "@/components/pricing/BillingToggle";

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);

  const plans = [
    {
      name: "Free",
      subtitle: "For trying out",
      price: { monthly: 0, annual: 0 },
      priceNote: annual ? "always free" : "always free",
      cta: { label: "Current plan", variant: "ghost" },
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
      cta: { label: "Get started", variant: "primary" },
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
      cta: { label: "Contact sales", variant: "outline" },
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
          <PricingCard key={plan.name} plan={plan} annual={annual} />
        ))}
      </div>
    </div>
  );
}
```

---

## Component: `BillingToggle`

**File:** `components/pricing/BillingToggle.tsx`

```tsx
export default function BillingToggle({
  annual,
  onToggle,
}: {
  annual: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="billing-toggle-row">
      <span className={`toggle-label ${!annual ? "active" : ""}`}>Monthly</span>
      <button
        role="switch"
        aria-checked={annual}
        onClick={onToggle}
        className={`toggle-track ${annual ? "on" : ""}`}
      >
        <span className="toggle-thumb" />
      </button>
      <span className={`toggle-label ${annual ? "active" : ""}`}>Annual</span>
      <span className="save-pill">Save 15%</span>
    </div>
  );
}
```

---

## Component: `PricingCard`

**File:** `components/pricing/PricingCard.tsx`

```tsx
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
}: {
  plan: Plan;
  annual: boolean;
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

      <button className={`plan-cta cta-${plan.cta.variant}`}>
        {plan.cta.label}
      </button>
    </div>
  );
}
```

---

## CSS (`styles/pricing.css`)

```css
.pricing-page {
  max-width: 960px;
  margin: 0 auto;
  padding: 48px 24px 64px;
}

/* Hero */
.pricing-hero {
  text-align: center;
  margin-bottom: 28px;
}
.pricing-title {
  font-size: 28px;
  font-weight: 500;
  color: #fff;
  margin-bottom: 8px;
}
.pricing-subtitle {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.45);
}

/* Toggle */
.billing-toggle-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 32px;
}
.toggle-label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.35);
  transition: color 0.15s;
}
.toggle-label.active {
  color: #fff;
}
.toggle-track {
  width: 40px;
  height: 22px;
  background: rgba(124, 111, 247, 0.25);
  border: 1px solid rgba(124, 111, 247, 0.4);
  border-radius: 11px;
  cursor: pointer;
  position: relative;
  transition: background 0.2s;
}
.toggle-track.on {
  background: #7c6ff7;
}
.toggle-thumb {
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 2px;
  left: 3px;
  transition: left 0.2s;
}
.toggle-track.on .toggle-thumb {
  left: 21px;
}
.save-pill {
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
  border: 1px solid rgba(74, 222, 128, 0.2);
  border-radius: 20px;
  font-size: 11px;
  font-weight: 500;
  padding: 3px 10px;
}

/* Grid */
.pricing-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

/* Card base */
.pricing-card {
  border-radius: 16px;
  padding: 22px 20px;
  border: 0.5px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
}

/* Featured card */
.pricing-card.featured {
  border: 1.5px solid rgba(124, 111, 247, 0.55);
  background: rgba(124, 111, 247, 0.06);
}

/* Badge */
.plan-badge {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%);
  background: #7c6ff7;
  color: #fff;
  font-size: 10px;
  font-weight: 500;
  padding: 3px 14px;
  border-radius: 20px;
  white-space: nowrap;
}

/* Plan header */
.plan-name {
  font-size: 14px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  margin-bottom: 2px;
}
.plan-subtitle {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  margin-bottom: 16px;
}

/* Price */
.price-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-bottom: 3px;
}
.price-main {
  font-size: 28px;
  font-weight: 500;
  color: #fff;
}
.price-original {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.25);
  text-decoration: line-through;
}
.price-per {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}
.price-note {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.28);
  margin-bottom: 18px;
}

/* Divider */
.card-divider {
  height: 0.5px;
  background: rgba(255, 255, 255, 0.08);
  margin-bottom: 14px;
}

/* Section label */
.section-label {
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.28);
  text-transform: uppercase;
  margin-bottom: 10px;
}

/* Features */
.feature-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
  flex: 1;
}
.feature-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
  line-height: 1.4;
}
.feature-list li i {
  font-size: 14px;
  color: #7c6ff7;
  flex-shrink: 0;
  margin-top: 1px;
}
.feature-list li.dim {
  color: rgba(255, 255, 255, 0.25);
}
.feature-list li.dim i {
  color: rgba(255, 255, 255, 0.18);
}

/* CTAs */
.plan-cta {
  width: 100%;
  padding: 11px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  margin-top: auto;
  transition: opacity 0.15s, background 0.15s;
}
.cta-ghost {
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.5);
  border: 0.5px solid rgba(255, 255, 255, 0.1);
}
.cta-ghost:hover {
  background: rgba(255, 255, 255, 0.1);
}
.cta-primary {
  background: #7c6ff7;
  color: #fff;
}
.cta-primary:hover {
  opacity: 0.88;
}
.cta-outline {
  background: transparent;
  color: #a89af8;
  border: 1px solid rgba(124, 111, 247, 0.35);
}
.cta-outline:hover {
  background: rgba(124, 111, 247, 0.1);
}

/* Responsive */
@media (max-width: 768px) {
  .pricing-grid {
    grid-template-columns: 1fr;
  }
  .pricing-card.featured {
    order: -1;
  }
}
```

---

## Design tokens — consistency with home page

| Property | Value | Same as home page? |
|----------|-------|--------------------|
| Page background | `#0f0f11` | Yes |
| Card background | `rgba(255,255,255,0.04)` | Yes |
| Card border | `0.5px solid rgba(255,255,255,0.08)` | Yes |
| Purple accent | `#7c6ff7` | Yes |
| Active/featured border | `1.5px solid rgba(124,111,247,0.55)` | Yes |
| Primary text | `#fff` | Yes |
| Secondary text | `rgba(255,255,255,0.45)` | Yes |
| Muted text | `rgba(255,255,255,0.28)` | Yes |
| Border radius (cards) | `16px` | Yes |
| Font family | `system-ui` (same as sidebar) | Yes |

---

## Checklist for Developer

- [ ] Replace current pricing page JSX with the new component structure above
- [ ] Create `components/pricing/PricingCard.tsx`
- [ ] Create `components/pricing/BillingToggle.tsx`
- [ ] Add `styles/pricing.css` (or merge into your global CSS / Tailwind layer)
- [ ] Wire Annual toggle: Pro monthly = ₹299, annual = ₹254 (shown as ₹299 struck through)
- [ ] Free and Institute cards have static prices — not affected by toggle
- [ ] "Contact sales" CTA links to your contact/sales route or opens a modal
- [ ] "Current plan" button is disabled/greyed for logged-in free users
- [ ] "Get started" CTA links to signup or upgrade flow
- [ ] Tabler Icons webfont already installed (from sidebar spec) — no extra install needed
- [ ] Test responsive: single column below 768px, featured card moves to top
- [ ] Confirm page background matches home page (`#0f0f11`) — no white flash
