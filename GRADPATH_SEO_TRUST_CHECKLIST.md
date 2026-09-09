# GradPath AI — SEO & Trust Checklist Implementation Brief

**Purpose:** Give an AI coding agent (Antigravity) a precise, scoped spec for adding 20
SEO/conversion/trust features to the existing GradPath AI codebase.

## 🚫 Non-negotiable ground rules (read first)

1. **Additive only.** Every task below must be implemented by *adding new files* or making
   *small, surgical edits* to existing files. Do not refactor, rename, reformat, or restyle
   anything that isn't explicitly listed in a task.
2. **No unrelated changes.** Do not touch business logic in `lib/`, `app/api/`, auth, payments,
   copilot, PYQ, study-path, or any `.tsx` component not named in a task.
3. **One task = one commit.** Implement and verify each of the 20 items as an isolated commit/PR
   so any single item can be reverted without affecting the others.
4. **Preserve existing behavior.** The app is a Next.js 15 App Router project
   (`app/layout.tsx`, `app/page.tsx`, client components with `"use client"`). Keep that
   architecture. New pages/components should follow the same conventions (TypeScript,
   Tailwind classes already in use, existing font variables `--font-serif` / `--font-sans`).
5. **No new heavy dependencies** unless a task explicitly calls for one (e.g. Google Analytics).
   Prefer plain Next.js/React/HTML solutions.
6. **Ask before assuming business facts.** Where a task needs real content (phone number,
   office address, review text, team photos, GA4 ID), insert a clearly marked
   `TODO(gradpath):` placeholder instead of inventing data.

---

## Current repo facts the agent should know

- Framework: Next.js (App Router), TypeScript, Tailwind.
- Root layout: `app/layout.tsx` — has a single static `export const metadata` object, no
  per-page metadata yet, no `viewport` export, includes `AppShell` + `Toaster`.
- Homepage: `app/page.tsx` — `"use client"`, chat-first product UI (not a classic marketing
  landing page).
- Existing marketing-style pages: `app/about/page.tsx`, `app/pricing/page.tsx` (+ `pricing.css`).
- Other routes: `app/career`, `app/copilot`, `app/onboarding`, `app/pyq`, `app/pyq-analysis`,
  `app/study-path`, `app/subscribe`, `app/auth/*`, `app/sandbox`, `app/debug`,
  `app/sentry-example-page`.
- `public/` currently only has generic svg placeholders + `logo.png`. No `robots.txt`,
  no `sitemap.xml`, no OG image.
- `@sentry/nextjs` and `@vercel/og` are already installed. No analytics package installed yet.
- No `not-found.tsx` (custom 404) exists yet.
- No legal/privacy page exists yet.

---

## 1. Custom 404 page
**Goal:** Branded, helpful "page not found" screen instead of the Next.js default.
**Files:** Create `app/not-found.tsx`.
**Scope:**
- Server component (no `"use client"` needed unless you add interactivity).
- Reuse existing Tailwind/typography conventions from `app/about/page.tsx`.
- Include: GradPath logo (`/logo.png`), a short friendly message, a primary button back to
  `/` (Home) and links to `/pricing` and `/about`.
- Do not modify `app/layout.tsx`, `middleware.ts`, or routing config.

## 2. CTA above the fold
**Goal:** A clear, visible call-to-action visitors see without scrolling on the main
marketing entry point(s).
**Files:** Edit `app/about/page.tsx` (and/or create `app/(marketing)` hero section if the
team decides `/about` is the marketing landing page — confirm before creating new routes).
**Scope:**
- Add/confirm a hero section at the very top with a headline, one-line subheading, and a
  single primary CTA button (e.g. "Get Started Free" → `/` or `/pricing`).
- Do not touch the chat app UI in `app/page.tsx`.

## 3. Internal links
**Goal:** Improve crawlability/UX by linking related pages to each other.
**Files:** Edit `app/about/page.tsx`, `app/pricing/page.tsx`, and the new pages created in
this checklist (case studies, FAQs, privacy policy, thank-you).
**Scope:**
- Add contextual `<Link>` (from `next/link`) references between: About ↔ Pricing ↔ Case
  Studies ↔ FAQ ↔ Privacy Policy.
- Add a lightweight footer (new component `app/components/SiteFooter.tsx`) with links to:
  Home, About, Pricing, Case Studies, FAQ, Privacy Policy. Include the footer only on
  marketing pages (About, Pricing, Case Studies, FAQ, Thank You, Privacy Policy) — do not
  inject it globally into `app/layout.tsx` if that would affect the in-app chat experience;
  instead import it directly into each marketing page, or confirm with the team before
  editing `layout.tsx`.

## 4. Thank-you page
**Goal:** Post-signup / post-checkout confirmation page.
**Files:** Create `app/thank-you/page.tsx`.
**Scope:**
- Simple static/server component: confirmation message, "what happens next" bullets,
  a CTA back to the product (`/`), and a link to support/contact.
- Check `app/subscribe/success/` — if a success page already exists for payments, this
  new `/thank-you` page is for general form/signup confirmations (e.g. contact form,
  waitlist) and should not duplicate or replace the existing subscribe-success flow.
- Wire it up only where a form currently has no redirect target (e.g. a future contact
  form); do not change existing checkout redirect logic in `lib/razorpay.ts` or
  `hooks/usePaymentRealtime.ts`.

## 5. Breadcrumbs
**Goal:** Simple breadcrumb trail on non-home marketing pages for navigation + SEO
(BreadcrumbList schema).
**Files:** Create `app/components/Breadcrumbs.tsx`; use it in `app/about/page.tsx`,
`app/pricing/page.tsx`, and new pages (Case Studies, FAQ, Privacy Policy).
**Scope:**
- Component takes an array of `{ label, href }` and renders `Home / Section / Page`.
- Also emit `BreadcrumbList` JSON-LD (see Item 17 for schema pattern) in the same
  component via a `<script type="application/ld+json">` tag.
- Do not add breadcrumbs to the chat app (`app/page.tsx`) or auth flows.

## 6. Case studies
**Goal:** Social-proof page showing real (or clearly-marked placeholder) student outcomes.
**Files:** Create `app/case-studies/page.tsx` (+ optional `app/case-studies/[slug]/page.tsx`
if multiple detailed studies are wanted later — start with a single list page only).
**Scope:**
- 3–6 case study cards: student name/initials, GTU branch/year, problem → how GradPath
  helped → result (e.g. "grade improvement", "time saved").
- Use `TODO(gradpath): replace with verified student outcome` placeholders for any content
  that isn't confirmed real data.
- Link from footer (Item 3) and from About page.

## 7. 5 FAQs
**Goal:** FAQ section answering common objections, plus FAQPage schema for rich snippets.
**Files:** Create `app/faq/page.tsx` and `app/components/FAQAccordion.tsx`.
**Scope:**
- Exactly 5 Q&A pairs to start (agent should propose sensible defaults, e.g.: "Is GradPath
  free?", "Which universities/branches is it built for?", "Is my data safe?", "How is this
  different from ChatGPT?", "How fast is support?") — mark any factual claims as
  `TODO(gradpath): confirm`.
- Accordion UI (client component) for expand/collapse.
- Emit `FAQPage` JSON-LD matching the rendered Q&A (see Item 17 pattern).
- Link this page from the footer and from Pricing page (near the CTA).

## 8. Response time promise
**Goal:** Trust-building statement about support responsiveness.
**Files:** Create a small reusable component `app/components/ResponseTimePromise.tsx`;
embed it on `app/pricing/page.tsx`, `app/faq/page.tsx`, and the new Contact/Thank-you page.
**Scope:**
- One short, honest line, e.g. "We reply to every support request within
  `TODO(gradpath): confirm hours (e.g. 24 hours)`." Style it as a small badge/callout,
  not a full section.

## 9. Sticky mobile CTA
**Goal:** Persistent bottom CTA bar on mobile viewports for marketing pages.
**Files:** Create `app/components/StickyMobileCTA.tsx`; import into `app/about/page.tsx`,
`app/pricing/page.tsx`, `app/case-studies/page.tsx`, `app/faq/page.tsx`.
**Scope:**
- `"use client"` component, fixed to bottom, `md:hidden` (Tailwind) so it only shows on
  mobile widths, single CTA button (e.g. "Start Free" → `/`).
- Do not add this to the in-app chat pages (`app/page.tsx`, `app/copilot`, `app/study-path`,
  etc.) — those already have their own mobile UI and a sticky CTA would collide with it.

## 10. robots.txt
**Goal:** Standard crawler directives + sitemap pointer.
**Files:** Create `app/robots.ts` (Next.js App Router metadata route — generates
`/robots.txt` automatically; do not hand-write a static file in `public/` to avoid
duplicate/conflicting routes).
**Scope:**
```ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/debug/", "/sandbox/"] },
    ],
    sitemap: "https://TODO(gradpath-domain).com/sitemap.xml",
  };
}
```
- Also create `app/sitemap.ts` (Next.js metadata route) listing public marketing routes only
  (`/`, `/about`, `/pricing`, `/case-studies`, `/faq`, `/privacy-policy`) — do not include
  auth, api, debug, or sandbox routes.

## 11. Unique page titles
**Goal:** Every route has a distinct, descriptive `<title>`.
**Files:** Convert marketing page files that are currently `"use client"` at the top level
so each has its own `export const metadata` (Next.js requires this in a Server Component,
so client-only pages need a small wrapper), OR add a co-located `layout.tsx`/`page.tsx`
metadata export where the page itself must stay a client component.
**Scope — apply this pattern per route:**
- `app/about/page.tsx`, `app/pricing/page.tsx`, `app/faq/page.tsx`,
  `app/case-studies/page.tsx`, `app/thank-you/page.tsx`, and any new privacy-policy page.
- Recommended approach: keep the existing client component as `*_Client.tsx` internals only
  if needed, but simplest safe path is: if the page is not already `"use client"`, just add
  `export const metadata: Metadata = { title: "...", description: "..." }` at the top of the
  `page.tsx` file. If the page **is** `"use client"` (e.g. `app/pricing/page.tsx`), create a
  sibling non-client wrapper, e.g.:
  - Rename current default export logic into `PricingPageClient` inside a new
    `app/pricing/PricingPageClient.tsx` (move the existing file's contents there, unchanged).
  - New `app/pricing/page.tsx` becomes a server component: exports `metadata` and simply
    renders `<PricingPageClient />`.
  - This is a **structural move, not a rewrite** — copy the file, do not alter its logic.
- Titles should follow the pattern: `"{Page Name} | GradPath AI"` (e.g.
  `"Pricing | GradPath AI"`, `"Frequently Asked Questions | GradPath AI"`).
- Update `app/layout.tsx` root `metadata.title` to use a `template`, e.g.
  `title: { default: "GradPath AI", template: "%s | GradPath AI" }`, then per-page titles
  can drop the suffix. This is the only change to `layout.tsx` needed for this item.

## 12. Meta descriptions
**Goal:** Unique, compelling `<meta name="description">` per page.
**Files:** Same files as Item 11.
**Scope:**
- Add a `description` field alongside each page's `metadata` export, 120–160 characters,
  specific to that page's content (not a copy-paste of the homepage description).

## 13. Social share image
**Goal:** Consistent Open Graph / Twitter card image when links are shared.
**Files:** Use existing `app/api/og/route.tsx` if present (there's already an
`app/api/og` folder using `@vercel/og`) — check it first and reuse it rather than building a
new image generator. If it's usable, reference it from `metadata.openGraph.images` /
`metadata.twitter.images` in `app/layout.tsx` (site-wide default) and per-page metadata where
a more specific image is warranted.
**Scope:**
- If `app/api/og/route.tsx` doesn't already produce a generic branded fallback image, add
  one *additional* case/param to it for a default "GradPath AI" card — do not change its
  existing usage elsewhere in the codebase.
- Add `openGraph` and `twitter` blocks to root `metadata` in `app/layout.tsx`:
  `{ openGraph: { images: ["/api/og"] }, twitter: { card: "summary_large_image", images: ["/api/og"] } }`.

## 14. Maps + directions
**Goal:** Show office/campus location for local trust signals.
**Files:** Create `app/components/LocationMap.tsx`; embed on a new `app/contact/page.tsx`
(create this simple contact page if one doesn't exist) and optionally on About.
**Scope:**
- Use a plain `<iframe>` Google Maps embed (no new API key/SDK dependency) pointed at
  `TODO(gradpath): confirm office address`.
- Include a plain-text address + a "Get Directions" link
  (`https://www.google.com/maps/dir/?api=1&destination=<address>`).

## 15. Real reviews
**Goal:** Testimonials section with genuine reviews (or clearly marked placeholders) plus
Review/AggregateRating schema.
**Files:** Create `app/components/Testimonials.tsx`; use on `app/about/page.tsx` and
`app/pricing/page.tsx`.
**Scope:**
- 3–6 short quotes with name/role (e.g. "3rd Year, Mechanical, GTU") —
  `TODO(gradpath): replace with verified reviews` where not confirmed.
- Add matching JSON-LD (`Review` / `AggregateRating`, see Item 17) only for reviews that are
  confirmed real — do not emit schema for placeholder text (this violates Google's structured
  data policies).

## 16. Alt text on images
**Goal:** All `<img>` / `next/image` usages have descriptive, non-empty `alt` attributes.
**Files:** Audit-only task — scan the codebase for images missing alt text; fix in place.
**Scope:**
- Run a repo-wide search for `<img` and `<Image` usages missing an `alt` prop or with
  `alt=""`/`alt="image"` placeholders.
- Fix only the `alt` attribute value on each match — do not change image sizes, `src`,
  layout, or surrounding markup.
- Include the new images added in this checklist (logo, case study avatars, team photos)
  from the start with correct alt text.

## 17. Local schema
**Goal:** JSON-LD structured data for `Organization` / `LocalBusiness` (+ reuse the
`BreadcrumbList` and `FAQPage` schema from Items 5 and 7).
**Files:** Create `app/components/JsonLd.tsx` (reusable script-injector), used once in
`app/layout.tsx` for the site-wide `Organization` schema, and reused within Breadcrumbs/FAQ
components for their respective schemas.
**Scope — Organization schema example:**
```ts
{
  "@context": "https://schema.org",
  "@type": "Organization", // or "LocalBusiness" if a physical office is confirmed
  "name": "GradPath AI",
  "url": "https://TODO(gradpath-domain).com",
  "logo": "https://TODO(gradpath-domain).com/logo.png",
  "address": { "@type": "PostalAddress", "streetAddress": "TODO(gradpath): confirm" }
}
```
- This is the only addition to `app/layout.tsx` for this item — a single
  `<script type="application/ld+json">` in `<head>`, rendered from static data, no logic
  changes elsewhere.

## 18. PP page (Privacy Policy)
**Goal:** Legal privacy policy page (also commonly required by Razorpay/payment providers
and Google Analytics).
**Files:** Create `app/privacy-policy/page.tsx`.
**Scope:**
- Standard privacy policy sections: what data is collected, how it's used, cookies/analytics
  disclosure (reference Item 19's GA4 usage), third parties (Supabase, Razorpay, Sentry,
  Groq/LLM providers already used per `lib/` — check `package.json`/`lib/` for exact vendors
  to name accurately), user rights, contact email.
- Mark unresolved legal specifics as `TODO(gradpath): legal review required`.
- Link from footer (Item 3) and from the pricing/checkout flow if a "By continuing you agree
  to our Privacy Policy" line doesn't already exist — add that line only as a small text
  addition near existing checkout CTA in `app/pricing/page.tsx`, without altering checkout
  logic.

## 19. Google Analytics
**Goal:** GA4 pageview + basic event tracking.
**Files:** Create `app/components/GoogleAnalytics.tsx`; add a single import/usage in
`app/layout.tsx`.
**Scope:**
- Use `next/script` with `strategy="afterInteractive"`, gated behind an env var
  `NEXT_PUBLIC_GA_MEASUREMENT_ID` (add to `.env.example` if one exists; do not commit real
  IDs).
- Standard GA4 snippet:
```tsx
"use client";
import Script from "next/script";

export default function GoogleAnalytics({ gaId }: { gaId: string }) {
  if (!gaId) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}');`}
      </Script>
    </>
  );
}
```
- In `app/layout.tsx`, add one line inside `<body>`:
  `<GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ""} />` — no other
  changes to layout structure, `AppShell`, or `Toaster`.
- Do not add GA to `app/debug` or `app/sandbox` routes if analytics should exclude internal
  testing pages (optional: guard with `usePathname()` if desired, otherwise leave global).
- Mention GA usage in the Privacy Policy (Item 18).

## 20. Team photo
**Goal:** Humanize the About page with a team section.
**Files:** Edit `app/about/page.tsx`; add images to `public/team/` (new subfolder).
**Scope:**
- Add a "Meet the Team" section with photo, name, role for each team member using
  `next/image`.
- Use `TODO(gradpath): add real team photo` placeholder images/paths until real assets are
  supplied — do not use stock photos of real, named, unaffiliated people.
- Ensure alt text follows Item 16 (e.g. `alt="{Name}, {Role} at GradPath AI"`).

---

## Suggested execution order (dependencies first)

1. `robots.txt` + `sitemap.ts` (10) — no dependencies.
2. `Breadcrumbs.tsx` + `JsonLd.tsx` (5, 17) — shared components other pages will use.
3. Page title/meta description restructuring (11, 12) — touches existing files, do this
   before adding new pages so the pattern is established once.
4. New pages: FAQ (7), Case Studies (6), Privacy Policy (18), Contact (14), Thank You (4).
5. Cross-linking + footer (3) once all pages above exist.
6. Trust components: Reviews (15), Response Time Promise (8), Team Photo (20).
7. Conversion components: CTA above the fold (2), Sticky Mobile CTA (9).
8. Alt text audit (16) — do last, as a sweep across everything just added plus pre-existing images.
9. Social share image (13) and Google Analytics (19) — site-wide `layout.tsx` touches, do
   last and in separate commits so they're trivially revertible.
10. Custom 404 (1) — independent, can be done any time.

## Definition of done (per item)
- [ ] New/edited files match the scope above only.
- [ ] `npm run build` (or project's build command) succeeds with no new TypeScript errors.
- [ ] No existing route, component, or API behavior changed outside what's listed.
- [ ] All placeholder content is marked with `TODO(gradpath): ...` and listed in the PR
      description for follow-up.
