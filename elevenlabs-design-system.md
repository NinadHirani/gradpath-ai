# ElevenLabs-Inspired Design System
> A complete reference for replicating ElevenLabs' editorial design language on your own site.
> Use this file as context when asking an AI to build or style your UI components.

---

## Core Philosophy

This design language reads like a **quiet editorial print magazine** — not a loud SaaS product. The visual identity is carried by **atmospheric photography and soft pastel gradient orbs**, not by saturated brand colors or heavy typography.

Key principles:
- Off-white canvas, warm near-black ink. No neon. No saturated CTAs.
- Display type is always **light weight (300)** — never bold.
- Pastel gradient orbs are **atmospheric decoration only** — never used as button fills or component backgrounds.
- Generous whitespace. Print-magazine pacing. 96px between page sections.

---

## Color Tokens

Use these exact hex values. Reference them by token name throughout your codebase.

```css
:root {
  /* Primary Action */
  --color-primary: #292524;
  --color-primary-active: #0c0a09;

  /* Surfaces */
  --color-canvas: #f5f5f5;        /* Main page background */
  --color-canvas-soft: #fafafa;   /* Subtle alternating sections */
  --color-canvas-deep: #0c0a09;   /* Dark hero bands */
  --color-surface-card: #ffffff;
  --color-surface-strong: #f0efed; /* Badges, icon plates */
  --color-surface-dark: #0c0a09;
  --color-surface-dark-elevated: #1c1917;

  /* Hairlines (dividers) */
  --color-hairline: #e7e5e4;
  --color-hairline-soft: #f0efed;
  --color-hairline-strong: #d6d3d1;

  /* Text */
  --color-ink: #0c0a09;           /* Display, primary text */
  --color-body: #4e4e4e;          /* Default body text */
  --color-body-strong: #292524;
  --color-muted: #777169;         /* Subtitles */
  --color-muted-soft: #a8a29e;    /* Disabled */
  --color-on-primary: #ffffff;
  --color-on-dark: #ffffff;
  --color-on-dark-soft: #a8a29e;

  /* Atmospheric Gradient Orbs — decoration ONLY */
  --gradient-mint: #a7e5d3;
  --gradient-peach: #f4c5a8;
  --gradient-lavender: #c8b8e0;
  --gradient-sky: #a8c8e8;
  --gradient-rose: #e8b8c4;

  /* Semantic */
  --color-success: #16a34a;
  --color-error: #dc2626;
}
```

---

## Typography

### Font Stack

```css
/* Display — editorial serif */
--font-display: 'EB Garamond', 'Times New Roman', serif;
/* Use font-weight: 300 ALWAYS for display. Never bold. */

/* Body, Nav, Buttons — same as ElevenLabs */
--font-body: 'Inter', sans-serif;
```

> **Note:** ElevenLabs uses licensed **Waldenburg Light**. The closest open-source substitute is **EB Garamond** at weight 300. Import from Google Fonts:
> ```html
> <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@300&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
> ```

### Type Scale

```css
/* Display — always font-family: var(--font-display), weight: 300 */
.display-mega  { font-size: 64px;  font-weight: 300; line-height: 1.05; letter-spacing: -1.92px; }
.display-xl    { font-size: 48px;  font-weight: 300; line-height: 1.08; letter-spacing: -0.96px; }
.display-lg    { font-size: 36px;  font-weight: 300; line-height: 1.17; letter-spacing: -0.36px; }
.display-md    { font-size: 32px;  font-weight: 300; line-height: 1.13; letter-spacing: -0.32px; }
.display-sm    { font-size: 24px;  font-weight: 300; line-height: 1.2;  letter-spacing: 0; }

/* Body / UI — font-family: var(--font-body) */
.title-md      { font-size: 20px;  font-weight: 500; line-height: 1.35; letter-spacing: 0; }
.title-sm      { font-size: 18px;  font-weight: 500; line-height: 1.44; letter-spacing: 0.18px; }
.body-md       { font-size: 16px;  font-weight: 400; line-height: 1.5;  letter-spacing: 0.16px; }
.body-strong   { font-size: 16px;  font-weight: 500; line-height: 1.5;  letter-spacing: 0.16px; }
.body-sm       { font-size: 15px;  font-weight: 400; line-height: 1.47; letter-spacing: 0.15px; }
.caption       { font-size: 14px;  font-weight: 400; line-height: 1.5;  letter-spacing: 0; }
.caption-upper { font-size: 12px;  font-weight: 600; line-height: 1.4;  letter-spacing: 0.96px; text-transform: uppercase; }
.btn-text      { font-size: 15px;  font-weight: 500; line-height: 1.0;  letter-spacing: 0; }
.nav-link      { font-size: 15px;  font-weight: 500; line-height: 1.4;  letter-spacing: 0; }
```

---

## Spacing & Layout

```css
:root {
  --space-xxs:     4px;
  --space-xs:      8px;
  --space-sm:      12px;
  --space-base:    16px;
  --space-md:      20px;
  --space-lg:      24px;
  --space-xl:      32px;
  --space-xxl:     48px;
  --space-section: 96px;  /* Between every major page section */
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 var(--space-xl);
}
```

---

## Border Radius

```css
:root {
  --rounded-xs:   4px;   /* Inline tags */
  --rounded-sm:   6px;   /* Compact rows */
  --rounded-md:   8px;   /* Inputs */
  --rounded-lg:   12px;  /* Compact cards */
  --rounded-xl:   16px;  /* Feature cards, pricing */
  --rounded-xxl:  24px;  /* Gradient orb cards */
  --rounded-pill: 9999px; /* ALL buttons and badges */
  --rounded-full: 9999px; /* Avatars, voice icons */
}
```

---

## Elevation

```css
/* Cards float above the off-white canvas */
.card {
  background: var(--color-surface-card);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-xl);
}

.card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}
```

---

## Components

### Atmospheric Gradient Orb

The brand's strongest visual pattern. A soft radial bloom drifting behind hero copy. **Never contains content.** Pure atmosphere.

```css
.gradient-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.55;
  pointer-events: none;
  z-index: 0;
}

/* Variants — pick one per section */
.orb-mint     { background: radial-gradient(circle, var(--gradient-mint) 0%, transparent 70%); }
.orb-peach    { background: radial-gradient(circle, var(--gradient-peach) 0%, transparent 70%); }
.orb-lavender { background: radial-gradient(circle, var(--gradient-lavender) 0%, transparent 70%); }
.orb-sky      { background: radial-gradient(circle, var(--gradient-sky) 0%, transparent 70%); }
.orb-rose     { background: radial-gradient(circle, var(--gradient-rose) 0%, transparent 70%); }
```

```html
<!-- Usage inside a hero or feature section -->
<section class="hero" style="position: relative; overflow: hidden;">
  <div class="gradient-orb orb-mint" style="width: 600px; height: 600px; top: -100px; left: 50%; transform: translateX(-50%);"></div>
  <div style="position: relative; z-index: 1;">
    <h1 class="display-mega">Your headline here</h1>
  </div>
</section>
```

---

### Buttons

```css
/* Primary — ink pill */
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 500;
  padding: 10px 20px;
  height: 40px;
  border-radius: var(--rounded-pill);
  border: none;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}

.btn-primary:active {
  background: var(--color-primary-active);
}

/* Outline — transparent pill */
.btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 500;
  padding: 10px 20px;
  height: 40px;
  border-radius: var(--rounded-pill);
  border: 1px solid var(--color-hairline-strong);
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}
```

---

### Top Navigation

```css
.top-nav {
  background: var(--color-canvas);
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-xl);
  border-bottom: 1px solid var(--color-hairline-soft);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-links {
  display: flex;
  gap: var(--space-xl);
  list-style: none;
}

.nav-links a {
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 500;
  text-decoration: none;
  opacity: 0.75;
}

.nav-links a:hover {
  opacity: 1;
}
```

---

### Hero Band

```css
.hero-band {
  background: var(--color-canvas);
  padding: var(--space-section) 0;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.hero-band h1 {
  font-family: var(--font-display);
  font-size: 64px;
  font-weight: 300;
  line-height: 1.05;
  letter-spacing: -1.92px;
  color: var(--color-ink);
  max-width: 800px;
  margin: 0 auto var(--space-lg);
}

.hero-band p {
  font-family: var(--font-body);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.16px;
  color: var(--color-body);
  max-width: 520px;
  margin: 0 auto var(--space-xl);
}

.hero-ctas {
  display: flex;
  gap: var(--space-sm);
  justify-content: center;
  align-items: center;
}
```

---

### Feature Cards

```css
/* 3-up grid */
.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-lg);
  padding: var(--space-section) 0;
}

.feature-card {
  background: var(--color-surface-card);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-xl);
  padding: var(--space-lg);
  color: var(--color-ink);
}

.feature-card h3 {
  font-family: var(--font-body);
  font-size: 20px;
  font-weight: 500;
  margin-bottom: var(--space-sm);
}

.feature-card p {
  font-family: var(--font-body);
  font-size: 16px;
  font-weight: 400;
  color: var(--color-body);
  line-height: 1.5;
  letter-spacing: 0.16px;
}

/* Responsive */
@media (max-width: 1024px) { .feature-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px)  { .feature-grid { grid-template-columns: 1fr; } }
```

---

### Badge / Pill Label

```css
.badge {
  display: inline-flex;
  align-items: center;
  background: var(--color-surface-strong);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.96px;
  text-transform: uppercase;
  padding: 4px 10px;
  border-radius: var(--rounded-pill);
}
```

---

### Text Input

```css
.text-input {
  background: var(--color-surface-card);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 16px;
  font-weight: 400;
  padding: 12px 16px;
  height: 44px;
  border-radius: var(--rounded-md);
  border: 1px solid var(--color-hairline-strong);
  outline: none;
  width: 100%;
  box-sizing: border-box;
}

.text-input:focus {
  border: 2px solid var(--color-ink);
}
```

---

### Pricing Tier Cards

```css
.pricing-card {
  background: var(--color-surface-card);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-xl);
  padding: var(--space-xl);
}

/* Featured tier — dark inversion */
.pricing-card.featured {
  background: var(--color-surface-dark);
  color: var(--color-on-dark);
  border-color: transparent;
}

.pricing-card.featured .price-muted {
  color: var(--color-on-dark-soft);
}
```

---

### Dark Hero Band

```css
.hero-dark {
  background: var(--color-canvas-deep);
  color: var(--color-on-dark);
  padding: var(--space-section) 0;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.hero-dark h1 {
  font-family: var(--font-display);
  font-size: 64px;
  font-weight: 300;
  line-height: 1.05;
  letter-spacing: -1.92px;
  color: var(--color-on-dark);
}

.hero-dark p {
  color: var(--color-on-dark-soft);
}
```

---

### CTA Band (Pre-footer)

```css
.cta-band {
  background: var(--color-canvas);
  padding: var(--space-section) 0;
  text-align: center;
}

.cta-band h2 {
  font-family: var(--font-display);
  font-size: 36px;
  font-weight: 300;
  line-height: 1.17;
  letter-spacing: -0.36px;
  color: var(--color-ink);
  margin-bottom: var(--space-xl);
}
```

---

### Footer

```css
.footer {
  background: var(--color-canvas);
  padding: 64px 48px;
  border-top: 1px solid var(--color-hairline);
}

.footer-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--space-xl);
}

.footer-link {
  background: transparent;
  color: var(--color-body);
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 400;
  text-decoration: none;
  display: block;
  margin-bottom: var(--space-xs);
}

.footer-link:hover {
  color: var(--color-ink);
}

@media (max-width: 768px) {
  .footer-grid { grid-template-columns: repeat(2, 1fr); }
}
```

---

## Responsive Breakpoints

```css
/* Mobile  : < 640px  — hero h1 → 32px, 1-up cards, hamburger nav */
/* Tablet  : 640–1024px — hero h1 → 48px, 2-up cards */
/* Desktop : 1024–1280px — full 64px hero, 3-up cards */
/* Wide    : > 1280px — content caps at 1200px */

@media (max-width: 640px) {
  .hero-band h1 { font-size: 32px; letter-spacing: -0.64px; }
  .gradient-orb { width: 300px !important; height: 300px !important; }
}

@media (min-width: 640px) and (max-width: 1024px) {
  .hero-band h1 { font-size: 48px; letter-spacing: -0.96px; }
}
```

---

## Tailwind CSS Config (if using Tailwind)

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        canvas:    '#f5f5f5',
        'canvas-soft': '#fafafa',
        ink:       '#0c0a09',
        primary:   '#292524',
        body:      '#4e4e4e',
        muted:     '#777169',
        hairline:  '#e7e5e4',
        card:      '#ffffff',
        'surface-strong': '#f0efed',
        'gradient-mint':     '#a7e5d3',
        'gradient-peach':    '#f4c5a8',
        'gradient-lavender': '#c8b8e0',
        'gradient-sky':      '#a8c8e8',
        'gradient-rose':     '#e8b8c4',
      },
      fontFamily: {
        display: ['"EB Garamond"', 'serif'],
        body:    ['Inter', 'sans-serif'],
      },
      borderRadius: {
        pill: '9999px',
        xxl:  '24px',
        xl:   '16px',
      },
      spacing: {
        section: '96px',
      },
    },
  },
}
```

---

## Rules for AI — Do's and Don'ts

### ✅ Do
- Use `--color-primary` (#292524 near-black) as the **only CTA background color**.
- Use the display font at **weight 300 always**. Never bold display copy.
- Use Inter at 400/500 for all body, nav, and button text.
- Apply subtle **positive letter-spacing (+0.15–0.18px)** on body text.
- Apply **negative letter-spacing** on display sizes (tighter).
- Use **pill radius** (`border-radius: 9999px`) on every button and badge.
- Use **`--rounded-xl` (16px)** for feature cards and pricing tiers.
- Use pastel gradient orbs (`blur + radial-gradient`) only as atmospheric decoration behind or around content — never as a component fill.
- Space sections with **96px padding**.

### ❌ Don't
- Don't introduce any saturated accent color for CTAs or highlights.
- Don't bold display headings. Weight 300 is the signature.
- Don't use gradient orb colors as button fills, text colors, or card backgrounds.
- Don't use `border-radius: 0` on any interactive element. Minimum is `--rounded-sm`.
- Don't drop body Inter to weight 300 — keep body at 400/500 for legibility.
- Don't use dark backgrounds by default — only for special hero bands.
- Don't add excessive drop shadows. Cards use only a **1px hairline border** and a single soft shadow on hover only.

---

## Gradient Orb Usage Pattern (Quick Reference)

| Orb Color | Hex Base | Best Used In |
|-----------|----------|--------------|
| Mint      | #a7e5d3  | Hero sections, product intros |
| Peach     | #f4c5a8  | Warm feature sections |
| Lavender  | #c8b8e0  | Testimonials, soft CTA bands |
| Sky       | #a8c8e8  | Tech/API feature sections |
| Rose      | #e8b8c4  | Pricing, highlights |

One orb per section. Never stack two orbs of different colors in the same viewport band.
