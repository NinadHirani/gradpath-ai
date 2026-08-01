# Spec: Remove Dashboard, Teacher, Recruiter & Mentor Features

**Codebase:** `gradpath-ai-blackboxai-enhancement-suggestions`
**Type:** Feature removal / simplification
**Author:** Claude (AI technical co-founder), diagnosed from uploaded ZIP on 2026-07-25
**Handoff to:** Antigravity (AI coding assistant)

---

## 0. Scope & Intent

Remove four things from the product, completely and cleanly:

1. **`/dashboard`** — the student "insights" page (charts, SRS widgets, classroom widget, PYQ insights, profile summary)
2. **Teacher feature** — teacher role, teacher dashboard, class management, classroom/messaging system
3. **Recruiter feature** — recruiter role, recruiter dashboard, candidates/jobs/applications
4. **Mentor feature** — the "🎓 Mentor" popup in chat and its backing API routes

This is a **removal + rewiring** task. The dangerous part isn't deleting files — it's the shared code these features quietly depend on (auth roles, middleware gating, redirects, a data-layer file that is misleadingly named "dashboard" but is *not* the dashboard page). Read **Section 1** fully before deleting anything.

After this change, the product has one role only (`student`), one primary hub (`/` — the AI chat home), and the app becomes: Home (chat) → Copilot → Career Simulator → PYQ Hub → Study Path → Sandbox → Pricing/About.

---

## 1. Critical Warnings — Read Before Touching Anything

### ⚠️ 1.1 — `lib/dashboard-store.ts` is NOT the dashboard page. DO NOT DELETE IT.

Despite the name, this file is a **data-persistence layer for AI-derived insights** (`saveUserInsights`, `getDashboardInsights`, `getUserInsights`). It is a load-bearing dependency of features you are *keeping*:

- `lib/career-engine.ts` → imports `saveUserInsights`
- `lib/copilot-engine.ts` → imports `saveUserInsights`
- `lib/central-intelligence.ts` → imports `getDashboardInsights`, `getUserInsights`
- `app/api/onboarding/complete/route.ts` → imports `saveUserInsights`

**Action:** Keep this file untouched. Only the `app/dashboard/` **UI folder** is being deleted. (Optional, out-of-scope-for-now cleanup: rename this file to `lib/insights-store.ts` in a future pass to stop this exact confusion from happening again — flag for Sir, don't do it in this task since it touches 4 files unnecessarily.)

### ⚠️ 1.2 — The classroom/messaging subsystem is teacher-feature-only. Confirmed via cross-reference, safe to delete wholesale.

`ClassroomWidget.tsx` (dashboard), `ClassCard.tsx`, `ClassMessagingHub.tsx`, `/api/student/classes`, `/api/student/join-class`, and `/api/messaging` have **no consumers outside the dashboard and teacher pages**. They exist solely to let students join classes a teacher created. Once teacher is gone, this entire chain is orphaned. Delete all of it — do not leave partial pieces "just in case."

### ⚠️ 1.3 — `getInstituteLicenseStatus()` in `lib/subscription-system.ts` is already dead code.

It's defined but has zero callers anywhere in the codebase (verified). It's teacher-licensing logic — delete the function, keep the rest of the file (used by Razorpay/credits logic elsewhere).

### ⚠️ 1.4 — `/dashboard` is currently the default post-auth landing page in 7+ places.

Signup, login, email confirmation, and subscription success all redirect to `/dashboard`. Every one of these must be repointed to `"/"` (the AI chat home), which is the only page that isn't behind an auth-gated feature. This is the single riskiest part of this change — miss one and users hit a 404 after signing up.

### ⚠️ 1.5 — Two components are already dead code, unrelated to this task.

`app/components/Header.tsx` and `app/components/Footer.tsx` are not imported anywhere in the app (verified — `Sidebar`/`TopBar` are the real nav, mounted via `AppShell.tsx`). They happen to *also* contain teacher/recruiter/dashboard links, which might make them look in-scope, but they render nowhere today. **Do not spend effort rewiring them.** Flagging as optional hygiene deletion in Section 6 — confirm with Sir before removing, since it's outside the literal ask.

---

## 2. Phase 1 — Delete `/dashboard`

### 2.1 Delete these files entirely

```
app/dashboard/page.tsx
app/dashboard/loading.tsx
app/dashboard/DashboardCharts.tsx
app/dashboard/DashboardProfileWrapper.tsx
app/dashboard/DashboardSRSWrapper.tsx
app/dashboard/EditGoalsModal.tsx
app/dashboard/PYQInsights.tsx
app/dashboard/ProfileEditor.tsx
app/dashboard/ProfileSummary.tsx
app/dashboard/SRSWidgets.tsx
app/dashboard/StudyPathWidget.tsx
app/dashboard/ClassroomWidget.tsx
app/dashboard/useProfileData.ts
```

Then delete the now-empty `app/dashboard/` directory.

**Verified:** none of these files are imported from outside `app/dashboard/`. Deleting the whole folder in one shot is safe.

### 2.2 Delete the classroom/messaging subsystem that only served the dashboard's `ClassroomWidget`

```
app/api/student/classes/route.ts
app/api/student/join-class/route.ts
app/api/messaging/route.ts
app/components/ClassCard.tsx
app/components/ClassMessagingHub.tsx
```

Delete the empty `app/api/student/` directory afterward if `join-class` and `classes` were its only children (check first — do not delete `app/api/student/` if anything else lives there).

> Note: `ClassMessagingHub.tsx` and `ClassCard.tsx` are also consumed by the Teacher pages being deleted in Phase 2 — they're being deleted once here and referenced again in Phase 2 for clarity, not deleted twice.

---

## 3. Phase 2 — Delete Teacher Feature

### 3.1 Delete these files entirely

```
app/teacher/dashboard/page.tsx
app/teacher/class/[id]/page.tsx
app/api/teacher/analytics/route.ts
app/api/teacher/classes/route.ts
app/api/teacher/classes/[id]/route.ts
app/api/teacher/license/route.ts
app/api/teacher/students/route.ts
migrations/phase-4-teacher-infra.sql   ← see 3.3, do not blindly delete
```

Delete the now-empty `app/teacher/` and `app/api/teacher/` directories.

### 3.2 Edit `lib/subscription-system.ts`

Remove the dead `getInstituteLicenseStatus` function (approx. line 190 onward — the one taking `teacherId` and returning license status). Keep the rest of the file intact; it backs Razorpay checkout and credits logic used elsewhere.

### 3.3 `migrations/phase-4-teacher-infra.sql` and `migrations/phase-5-messaging.sql`

**Do not delete these migration files.** SQL migrations are a historical record of what ran against the database — deleting the file doesn't undo the tables, and removing it breaks migration history/reproducibility for anyone rebuilding the DB from scratch. Instead:

- Leave both files in `migrations/` untouched.
- Create a **new** migration, `migrations/006_drop_teacher_recruiter_tables.sql`, that explicitly drops the teacher/classroom/messaging tables those two migrations created (classes, class enrollments, class messages, institute licenses — confirm exact table names against `phase-4-teacher-infra.sql` and `phase-5-messaging.sql` before writing the `DROP TABLE` statements, since I don't have DB introspection access from the ZIP alone).
- This keeps a clean, auditable history: table created → table dropped, instead of silently erasing the record that it ever existed.

---

## 4. Phase 3 — Delete Recruiter Feature

### 4.1 Delete these files entirely

```
app/recruiter/page.tsx
app/recruiter/layout.tsx
app/recruiter/candidates/page.tsx
app/recruiter/jobs/create/page.tsx
app/api/recruiter/applications/route.ts
app/api/recruiter/candidates/route.ts
app/api/recruiter/jobs/route.ts
```

Delete the now-empty `app/recruiter/` and `app/api/recruiter/` directories.

### 4.2 Remove the `show_to_recruiters` opt-in flag

This field exists purely to let students opt into recruiter visibility. With recruiters gone, it's dead weight. Remove it from:

- `lib/supabase.ts` — delete the `show_to_recruiters: boolean;` field from the profile type (around line 45).
- `app/onboarding/page.tsx` — remove the `showToRecruiters: true` toggle/state (around line 84) and any related UI copy in the onboarding form.
- `app/api/onboarding/complete/route.ts` — remove the `showToRecruiters` param parsing and the `show_to_recruiters: showToRecruiters` field in the Supabase upsert payload.

### 4.3 Database

Same approach as 3.3: don't delete recruiter-related SQL from existing migration files. Add the `show_to_recruiters` column drop and any recruiter tables to the same new `migrations/006_drop_teacher_recruiter_tables.sql` file from Phase 2.

---

## 5. Phase 4 — Delete Mentor Feature

### 5.1 Delete these files entirely

```
app/components/MentorPopup.tsx
app/api/mentor/context/route.ts
app/api/mentor/daily-briefing/route.ts
```

`daily-briefing` has zero callers anywhere in the codebase already (verified) — it's already-dead code, safe to remove outright.

### 5.2 Edit `app/components/ChatPanel.tsx`

Remove all mentor wiring:

- Delete the import: `import MentorPopup from "./MentorPopup";`
- Delete the state: `const [showMentorPopup, setShowMentorPopup] = useState(false);`
- Delete the `handleOpenMentor` function and its `window.addEventListener("chat_action_open_mentor", ...)` / `removeEventListener` pair (in the effect around line 344–355).
- Delete the `<MentorPopup isOpen={showMentorPopup} ... />` render block (around line 634–641).

### 5.3 Edit `app/components/TopBar.tsx`

- Delete the `handleOpenMentor` function (around line 163–165) that dispatches `chat_action_open_mentor`.
- Delete the Mentor button block:
  ```tsx
  {isChatPage && (
    <button className="topbar-btn topbar-btn-mentor" onClick={handleOpenMentor}>
      🎓 Mentor
    </button>
  )}
  ```

No other file references the mentor feature — this is fully contained to the three files above plus the two callsites in ChatPanel/TopBar.

---

## 6. Phase 5 — Navigation & Redirect Rewiring

This is the part that actually keeps the app from breaking. Every link/redirect that pointed at a route you just deleted needs a new destination. **Default destination for all of these: `"/"`** (the AI chat home — it's the only unauthenticated-safe, always-available page). Flagging this as a default assumption, not a hard requirement — if Sir wants a different landing page (e.g. `/copilot` or `/study-path`), swap the target string everywhere below.

### 6.1 `app/components/Sidebar.tsx` (the real, live nav)

Remove the `Dashboard` entry from `navItems`, and delete the entire `userItems` array + its rendered "Users" section (Teacher/Recruiter links):

```tsx
// DELETE this whole array and its <div className="sidebar-section-label">Users</div>
// + <nav> block that maps over it (lines ~48-51 and ~115-126)
const userItems = [
  { href: "/teacher/dashboard", label: "For Teachers", icon: "school" },
  { href: "/recruiter", label: "For Recruiters", icon: "users" },
];
```

Updated `navItems` (Dashboard entry removed):
```tsx
const navItems = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/career", label: "Career Simulator", icon: "briefcase" },
  { href: "/pyq", label: "PYQ Hub", icon: "file-text" },
  { href: "/copilot", label: "Academic Copilot", icon: "robot" },
  { href: "/sandbox", label: "Mini GPT Lab", icon: "cpu" },
];
```

### 6.2 `app/components/ChatPanel.tsx` — home chip

Around line 896, change:
```tsx
<Link href="/dashboard" className="home-chip">
  Dashboard
</Link>
```
Either delete this chip entirely, or repoint it to a still-existing feature (e.g. `/copilot` or `/career`). **Recommendation:** delete it — the remaining chips (`Career Simulator`, etc.) already cover navigation, and there's no dashboard to link to anymore.

### 6.3 `app/auth/signup/page.tsx` — remove role selection entirely

This file currently lets a new user choose `student | teacher | recruiter` and redirects accordingly. With only one role left, the picker serves no purpose and just adds friction to signup.

- Delete the `UserRole` type, `ROLE_OPTIONS` array, and the `role` state.
- Delete the entire "Role Selector" UI block (`auth-role-selector`, lines ~144-165).
- Simplify the redirect: replace the `redirectMap` object + `router.push(redirectMap[role])` with a flat `router.push("/")`.
- In the signup POST body, drop `role` from the payload (or hardcode `role: "student"` if the API route still expects the field — see 6.6).

### 6.4 `app/auth/login/page.tsx`

Line ~38: change `router.push("/dashboard")` → `router.push("/")`.

### 6.5 `app/auth/confirm/page.tsx`

Both occurrences (lines ~35 and ~44) of `router.replace("/dashboard")` → `router.replace("/")`.

### 6.6 `app/api/auth/signup/route.ts`

This route validates `role` against `['student', 'teacher', 'recruiter']` and stores it. Since the signup UI (6.3) no longer sends a role:

- Change the validation to only accept `'student'` (or default to `'student'` if `role` is missing, so the route doesn't hard-fail on old clients/tests).
- Keep storing `role: 'student'` in the profile insert — **do not** remove the `role` column from the DB or the `UserProfile` type in `lib/supabase.ts`. Leaving the column in place costs nothing and avoids a schema migration for a value that might matter again later (e.g. `admin`, which still exists and is checked in middleware).

### 6.7 `app/subscribe/success/page.tsx`

Two buttons currently point post-checkout:
```tsx
<Link href="/">...Go to Dashboard</Link>
<Link href="/dashboard">...View Analytics</Link>
```
Collapse to a single CTA pointed at `"/"` — delete the second "View Analytics" button (there's no analytics page anymore) and update the remaining button's label from "Go to Dashboard" to something accurate, e.g. "Start Learning" or "Go to Home".

### 6.8 `app/about/page.tsx`

Line ~197: `<Link href="/dashboard" className="about-cta-secondary">` → change target to `"/"`. Update the button copy if it references "Dashboard" specifically.

### 6.9 `app/study-path/[planId]/today/page.tsx`

Line ~177: `"Back to Dashboard"` link/button — repoint to `"/"` or `/study-path` (whichever makes more sense in context; recommend `/study-path` since that's the more relevant "back" target for a study-plan sub-page). Update the label to match the new destination.

### 6.10 `app/pricing/page.tsx` — remove the Institute/Teacher tier

The third pricing plan, `"Pro (Institute)"`, is explicitly a teacher/school-seat plan (`"Unlimited teachers"`, `"Unlimited classes"`, `"Batch analytics dashboard"`). Delete this plan object from the `plans` array entirely, and delete the corresponding `else if (planName === "Pro (Institute)")` branch in `handleCtaClick`. Confirm with Sir whether the pricing grid should now show 2 plans (Free/Pro) or whether a replacement 3rd tier is wanted later — for now, remove cleanly rather than leaving a stub.

### 6.11 `app/components/Header.tsx` and `app/components/Footer.tsx` (dead code, optional)

Both files are unused (not imported anywhere — see Warning 1.5) but contain Dashboard/Teacher/Recruiter links that would be stale if these were ever wired up later. Since they're out of the literal ask and currently harmless (they render nothing), leaving them is fine. **Optional:** delete both files as hygiene cleanup in the same PR, since dead code with stale links is a minor landmine for a future contributor. Flagging for Sir's call — not doing it by default in this spec to keep the diff focused on the actual ask.

---

## 7. Phase 6 — Middleware Simplification

### 7.1 `middleware.ts`

Three changes:

**a) Protected paths** — remove `/teacher` and `/recruiter` from the list (line ~53):
```ts
// Before
const protectedPaths = ["/dashboard", "/copilot", "/study", "/pyq-analysis", "/career", "/flashcards", "/teacher", "/recruiter"];
// After
const protectedPaths = ["/copilot", "/study", "/pyq-analysis", "/career", "/flashcards"];
```
(`/dashboard` also drops out since the route no longer exists.)

**b) Role-restricted routes** — remove the teacher/recruiter entries (lines ~104-108):
```ts
// Before
const roleRestrictedRoutes = [
  { prefix: "/teacher", allowedRoles: ["teacher", "admin"] },
  { prefix: "/recruiter", allowedRoles: ["recruiter", "admin"] },
  { prefix: "/admin", allowedRoles: ["admin"] },
];
// After
const roleRestrictedRoutes = [
  { prefix: "/admin", allowedRoles: ["admin"] },
];
```
(Leave `/admin` as-is — out of scope, and no admin pages currently exist so this is inert either way.)

**c) Two redirect targets inside middleware itself** point at `/dashboard` and must change to `/`:
- Line ~114 (unauthorized role redirect): `url.pathname = "/dashboard"` → `url.pathname = "/"`
- Line ~125 (already-authenticated user hitting `/auth/*`): `url.pathname = "/dashboard"` → `url.pathname = "/"`

---

## 8. File Change Summary

| File | Action |
|---|---|
| `app/dashboard/**` (13 files) | **Delete folder** |
| `app/teacher/**` (2 pages) | **Delete folder** |
| `app/api/teacher/**` (5 routes) | **Delete folder** |
| `app/recruiter/**` (4 pages) | **Delete folder** |
| `app/api/recruiter/**` (3 routes) | **Delete folder** |
| `app/api/student/classes/route.ts` | Delete |
| `app/api/student/join-class/route.ts` | Delete |
| `app/api/messaging/route.ts` | Delete |
| `app/components/ClassCard.tsx` | Delete |
| `app/components/ClassMessagingHub.tsx` | Delete |
| `app/components/MentorPopup.tsx` | Delete |
| `app/api/mentor/context/route.ts` | Delete |
| `app/api/mentor/daily-briefing/route.ts` | Delete |
| `lib/dashboard-store.ts` | **Keep — do not touch** |
| `lib/subscription-system.ts` | Edit — remove `getInstituteLicenseStatus` only |
| `lib/supabase.ts` | Edit — remove `show_to_recruiters` field |
| `app/components/Sidebar.tsx` | Edit — remove Dashboard nav item + Users section |
| `app/components/ChatPanel.tsx` | Edit — remove Mentor wiring + Dashboard home-chip |
| `app/components/TopBar.tsx` | Edit — remove Mentor button + handler |
| `app/auth/signup/page.tsx` | Edit — remove role picker, flatten redirect |
| `app/api/auth/signup/route.ts` | Edit — accept/default `role: 'student'` only |
| `app/auth/login/page.tsx` | Edit — redirect `/dashboard` → `/` |
| `app/auth/confirm/page.tsx` | Edit — redirect `/dashboard` → `/` (x2) |
| `app/subscribe/success/page.tsx` | Edit — collapse to one CTA → `/` |
| `app/about/page.tsx` | Edit — CTA target `/dashboard` → `/` |
| `app/study-path/[planId]/today/page.tsx` | Edit — "Back to Dashboard" target |
| `app/pricing/page.tsx` | Edit — remove Institute/Teacher plan |
| `app/onboarding/page.tsx` | Edit — remove `showToRecruiters` toggle |
| `app/api/onboarding/complete/route.ts` | Edit — remove `showToRecruiters` handling |
| `middleware.ts` | Edit — protected paths, role routes, 2 redirect targets |
| `migrations/006_drop_teacher_recruiter_tables.sql` | **New file** — table drops |
| `app/components/Header.tsx`, `Footer.tsx` | Optional / confirm with Sir (dead code, not in original scope) |

---

## 9. Testing Checklist (post-implementation)

- [ ] Sign up as a new user → lands on `/` (not a 404), no role picker shown
- [ ] Log in as existing user → lands on `/`, not `/dashboard`
- [ ] Confirm email link → lands on `/`
- [ ] Complete Razorpay checkout → success page shows one working CTA, no dead "View Analytics" link
- [ ] Visit `/dashboard`, `/teacher/dashboard`, `/recruiter` directly → all 404 cleanly (no crash, no infinite redirect loop)
- [ ] Sidebar shows: Home, Career Simulator, PYQ Hub, Academic Copilot, Mini GPT Lab, Pricing, About — no Dashboard, no "Users" section
- [ ] Chat page: no "🎓 Mentor" button in TopBar, no home-chip linking to Dashboard
- [ ] Career Simulator and Academic Copilot still save insights correctly (regression check on `lib/dashboard-store.ts` consumers — this is the one place a bad delete would silently break something)
- [ ] Onboarding flow completes without a "show to recruiters" toggle, and doesn't error on the removed field
- [ ] Pricing page renders 2 plans cleanly, no broken "Contact sales" button remnants
- [ ] `npm run build` — no leftover imports of deleted files (`MentorPopup`, `ClassCard`, `ClassMessagingHub`, dashboard components) causing type errors

---

## 10. Open Decisions for Sir

1. **Home chip removal (6.2):** delete the Dashboard chip outright, or repoint it to something else?
2. **"Back to Dashboard" on study-path/today (6.9):** send to `/` or `/study-path`?
3. **Pricing tier (6.10):** leave at 2 plans (Free/Pro), or is a replacement institutional/team tier planned later?
4. **Header.tsx / Footer.tsx (6.11):** delete now as hygiene cleanup, or leave untouched since out of original scope?
5. **`role` column (6.6):** confirmed keeping it in the DB/type (just unused values going forward) rather than a schema migration — flag if you'd rather fully drop `teacher`/`recruiter` as possible enum values too.
