# GradPath AI — Sidebar Layout Implementation Guide

> **Goal:** Replace the current top `<Header>` navbar with the dark left-sidebar layout shown in the GradPath AI screenshot. The sidebar must be consistent across **all pages** (home, login, signup, dashboard, career, pyq, copilot, sandbox, teacher, recruiter, pricing, about). The login page should render _inside_ the same sidebar shell — not as a standalone full-screen page.

---

## 1. What Changes at the Layout Level

Your current `app/layout.tsx` wraps everything in:

```tsx
<Header />
{children}
<CtaBand />
<Footer />
```

You need to change it to a **two-column shell**: sidebar on the left, main content on the right.

### New `app/layout.tsx`

```tsx
import type { Metadata } from "next";
import { EB_Garamond, Inter } from "next/font/google";
import Sidebar from "./components/Sidebar";   // ← new component
import { Toaster } from "sonner";
import "./globals.css";

const ebGaramond = EB_Garamond({ subsets: ["latin"], weight: ["400","500"], variable: "--font-serif" });
const inter = Inter({ subsets: ["latin"], weight: ["400","500","600"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "GradPath AI",
  description: "Your AI-powered academic strategist for GTU engineering students.",
};

const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${ebGaramond.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* KaTeX — keep as before */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css" />
      </head>
      <body>
        <div className="gradpath-shell">
          <Sidebar />
          <main className="gradpath-main">
            {children}
          </main>
        </div>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
```

> **Remove** `<CtaBand />` and `<Footer />` from the root layout — or keep Footer inside `gradpath-main` if you still want it.

---

## 2. Create `app/components/Sidebar.tsx`

This is the persistent left panel. It is a **Client Component** (needs `usePathname` and auth state).

```tsx
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import ThemeToggle from "./ThemeToggle";

// ── Nav items — match the screenshot exactly ────────────────────────────────
const NAV_ITEMS = [
  { href: "/",                  label: "Home",             icon: "🏠" },
  { href: "/dashboard",         label: "Academic Dashboard", icon: "📈" },
  { href: "/career",            label: "Career Simulator",  icon: "💼" },
  { href: "/pyq",               label: "PYQ Hub",           icon: "📋" },
  { href: "/copilot",           label: "Academic Copilot",  icon: "🎓" },
  { href: "/sandbox",           label: "Mini GPT Lab",      icon: "🧪" },
  { href: "/teacher/dashboard", label: "For Teachers",      icon: "👨‍🏫" },
  { href: "/recruiter",         label: "For Recruiters",    icon: "💎" },
  { href: "/pricing",           label: "Pricing",           icon: "💎" },
  { href: "/about",             label: "About",             icon: "ℹ️"  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const [user, setUser]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    ["onboarding_deferred","onboarding_step","onboarding_data","onboarding_done"]
      .forEach(k => localStorage.removeItem(k));
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <>
      {/* ── Mobile hamburger button (shows only on small screens) ── */}
      <button
        className="sidebar-hamburger"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        ☰
      </button>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── The sidebar itself ── */}
      <aside className={`gradpath-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>

        {/* Logo */}
        <div className="sidebar-logo">
          <img src="/logo.png" alt="GradPath AI" className="sidebar-logo-img" />
          {/* If you don't have logo.png, use text: */}
          {/* <span className="sidebar-logo-text"><strong>GradPath</strong> <span className="text-accent">AI</span></span> */}
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-nav-item ${
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href))
                  ? "sidebar-nav-item--active"
                  : ""
              }`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              <span className="sidebar-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="sidebar-footer">
          <ThemeToggle />

          {!loading && (
            user ? (
              <button onClick={handleSignOut} className="sidebar-auth-btn">
                Sign Out
              </button>
            ) : (
              <Link href="/auth/login" className="sidebar-auth-btn sidebar-auth-btn--primary">
                Sign In
              </Link>
            )
          )}

          {/* Avatar / profile shortcut */}
          <div className="sidebar-avatar">
            <span>N</span> {/* Replace with user initials or avatar */}
          </div>
        </div>
      </aside>
    </>
  );
}
```

---

## 3. CSS — Add to `app/globals.css`

Add these rules. They use your existing CSS variables (`--bg-primary`, `--accent-primary`, etc.) so dark/light mode works automatically.

```css
/* ═══════════════════════════════════════════════════════
   GRADPATH SHELL — Two-column layout
   ═══════════════════════════════════════════════════════ */

.gradpath-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg-primary);
}

/* ── Sidebar ───────────────────────────────────────────── */
.gradpath-sidebar {
  width: 260px;
  min-width: 260px;
  height: 100vh;
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-secondary);          /* dark panel */
  border-right: 1px solid var(--border-subtle);
  padding: 24px 16px;
  overflow-y: auto;
  z-index: 100;
}

/* ── Main content area ─────────────────────────────────── */
.gradpath-main {
  flex: 1;
  min-width: 0;                             /* prevents overflow */
  overflow-y: auto;
  background: var(--bg-primary);
}

/* ── Logo ──────────────────────────────────────────────── */
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 8px 28px;
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 20px;
}

.sidebar-logo-img {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

.sidebar-logo-text {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sidebar-logo-text .text-accent {
  color: var(--accent-primary);
}

/* ── Nav items ─────────────────────────────────────────── */
.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
}

.sidebar-nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
  cursor: pointer;
}

.sidebar-nav-item:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.sidebar-nav-item--active {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  font-weight: 600;
}

/* Active left accent bar */
.sidebar-nav-item--active::before {
  content: "";
  position: absolute;
  left: 0;
  height: 60%;
  width: 3px;
  border-radius: 0 2px 2px 0;
  background: var(--accent-primary);
}
.sidebar-nav-item { position: relative; }

.sidebar-nav-icon {
  font-size: 1rem;
  width: 20px;
  text-align: center;
  flex-shrink: 0;
}

.sidebar-nav-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Sidebar footer ────────────────────────────────────── */
.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--border-subtle);
  margin-top: 16px;
}

.sidebar-auth-btn {
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
  border: 1px solid var(--border-subtle);
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  transition: all 0.15s;
  text-decoration: none;
  display: block;
}

.sidebar-auth-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-default);
}

.sidebar-auth-btn--primary {
  background: transparent;
  color: var(--text-secondary);
}

.sidebar-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-secondary);
  cursor: pointer;
}

/* ── Mobile ────────────────────────────────────────────── */
.sidebar-hamburger {
  display: none;
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 200;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 1.1rem;
  cursor: pointer;
  color: var(--text-primary);
}

.sidebar-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 150;
}

@media (max-width: 768px) {
  .gradpath-sidebar {
    position: fixed;
    left: -280px;
    top: 0;
    height: 100vh;
    width: 260px;
    z-index: 160;
    transition: left 0.25s ease;
    box-shadow: 4px 0 24px rgba(0,0,0,0.3);
  }

  .gradpath-sidebar.sidebar-open {
    left: 0;
  }

  .sidebar-hamburger {
    display: block;
  }

  .sidebar-overlay {
    display: block;
  }

  .gradpath-main {
    /* On mobile, content takes full width; sidebar floats over it */
    padding-top: 60px; /* space for hamburger button */
  }
}
```

---

## 4. Update the Login Page

The current login page is a standalone full-screen. Since `app/layout.tsx` now wraps _everything_ in the sidebar shell, the login page **automatically gets the sidebar** — you just need to remove its own `min-h-screen` centering wrapper and let it sit inside the main content area.

### Replace `app/auth/login/page.tsx` content area:

Change the outermost `<div>` from:

```tsx
// BEFORE — full-screen standalone
<div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6 relative overflow-hidden">
```

To:

```tsx
// AFTER — sits inside the sidebar layout like any other page
<div className="flex items-center justify-center min-h-[calc(100vh-48px)] p-6 relative overflow-hidden">
```

That's the **only change** needed to the login page. Everything else (form fields, Google button, error states) stays exactly the same.

> **Why it works:** The root layout now provides the sidebar. The login page is just the right-side content. The sidebar shows "Sign In" in the footer (since the user is not authenticated), which is visually consistent.

---

## 5. Delete the Old `Header` From Layout

In `app/layout.tsx`, **remove** these lines:

```tsx
// DELETE these imports:
import Header from "./components/Header";
import Footer from "./components/Footer";
import CtaBand from "./components/CtaBand";

// DELETE these from the JSX:
<Header />
<CtaBand />
<Footer />
```

The old `Header` component (`app/components/Header.tsx`) can be kept as a file but is no longer used in the root layout. If you have any page that imports it directly, remove those imports too.

---

## 6. Pages That Need Minor Padding Adjustments

Because the old layout had a top header (typically ~64px), some pages use `padding-top` or `margin-top` to avoid hiding under the header. Search for these patterns and remove them:

```bash
# Find pages with header-offset padding
grep -r "pt-\[64px\]\|mt-\[64px\]\|padding-top.*64\|header-offset" app/ --include="*.tsx"
```

Replace any found instances with `pt-0` or remove entirely — the sidebar doesn't overlap page content.

---

## 7. Home Page (`app/page.tsx`) — No Code Changes Needed

The home page code is unchanged. Since the layout now provides the sidebar, the existing hero section, quick-access grid, and chat panel all sit inside `gradpath-main` automatically.

The **Quick Starts** section in the screenshot (Academic Dashboard, Career Simulator, Academic Copilot cards) already exists in `page.tsx` as the `quick-access-grid` div — it will render as-is.

The placeholder text **"Ask GradPath AI about your academic strategy..."** in the chat area is already your `ChatPanel` component's empty state.

---

## 8. New Chat Button (Top of Sidebar or Main Area)

The screenshot shows a **"+ New Chat"** button at the top of the content area (not the sidebar). Add this to your home page or to a `TopBar` component placed at the top of `gradpath-main`:

```tsx
// Option A: Add directly to app/page.tsx, above the hero section
<div className="flex items-center gap-3 px-6 pt-5 pb-2">
  <button
    onClick={() => {/* reset chat state */}}
    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-default)] transition"
  >
    <span>+</span> New Chat
  </button>
</div>
```

---

## 9. Sign In Button (Top Right of Content Area)

The screenshot shows "Sign In" in the top-right of the content header. Add a thin `<TopBar>` component inside `gradpath-main`:

### `app/components/TopBar.tsx`

```tsx
"use client";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function TopBar() {
  return (
    <div className="topbar">
      <div className="topbar-left">
        <button className="topbar-new-chat">+ New Chat</button>
      </div>
      <div className="topbar-right">
        <ThemeToggle />
        <Link href="/auth/login" className="topbar-signin">Sign In</Link>
      </div>
    </div>
  );
}
```

Add to globals.css:

```css
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  position: sticky;
  top: 0;
  z-index: 10;
}

.topbar-left, .topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar-new-chat {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border-radius: 10px;
  font-size: 0.85rem;
  font-weight: 500;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  cursor: pointer;
  transition: border-color 0.15s;
}

.topbar-new-chat:hover {
  border-color: var(--border-default);
}

.topbar-signin {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  text-decoration: none;
  transition: color 0.15s;
}

.topbar-signin:hover {
  color: var(--text-primary);
}
```

Then in `app/layout.tsx`, insert `<TopBar />` at the top of `gradpath-main`:

```tsx
<main className="gradpath-main">
  <TopBar />
  {children}
</main>
```

---

## 10. Logo / Branding

The screenshot shows a **GradPath AI** logo with a graduation cap and circuit design. Your image upload included `Gemini_Generated_Image_fyzkl1fyzkl1fyzk.png` which appears to be this logo.

To use it:
1. Copy that image to `public/logo.png`
2. The `Sidebar.tsx` code above already references `<img src="/logo.png" />` — no further change needed.

If you want to use text-only branding until the image is placed:

```tsx
// In Sidebar.tsx, replace the <img> with:
<div className="sidebar-logo-text">
  <strong>GradPath</strong>{" "}
  <span style={{ color: "var(--accent-primary)" }}>AI</span>
</div>
```

---

## 11. Summary — Files to Create / Modify

| File | Action |
|------|--------|
| `app/layout.tsx` | Replace `<Header>` + `<CtaBand>` + `<Footer>` with `<Sidebar>` + `<TopBar>` |
| `app/components/Sidebar.tsx` | **Create** — the persistent left nav |
| `app/components/TopBar.tsx` | **Create** — "+ New Chat" + "Sign In" strip |
| `app/auth/login/page.tsx` | Change outermost div from `min-h-screen flex` to `flex items-center justify-center min-h-[calc(100vh-48px)]` only |
| `app/globals.css` | Add all CSS blocks from Section 3 and Section 9 above |
| `public/logo.png` | Copy `Gemini_Generated_Image_fyzkl1fyzkl1fyzk.png` here |
| `app/components/Header.tsx` | Keep file, but **remove from layout** — no longer rendered in root |

> **Nothing else in any other page file needs to change.** The sidebar wraps everything through the root layout.

---

## 12. Quick Checklist Before Testing

- [ ] `app/layout.tsx` no longer imports or renders `<Header />`
- [ ] `Sidebar.tsx` and `TopBar.tsx` created in `app/components/`
- [ ] CSS blocks added to `globals.css`
- [ ] `public/logo.png` placed (or text logo used)
- [ ] Login page outer div updated (one line change)
- [ ] Run `npm run dev` and check: Home → Dashboard → Login → PYQ Hub — sidebar should be identical on all
- [ ] Resize window to 768px or less — hamburger menu should appear
