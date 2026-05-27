# Phase 3: Monetization & Scale 💰

> **Status**: After Phase 2 completion
> **Timeline**: 2-3 weeks
> **Revenue Model**: B2B2C — Institute licenses

---

## Why Phase 3?

After Phase 2, you have:
- ✅ AI that knows each student
- ✅ Real student dashboards with retention tracking
- ✅ PYQ analysis tied to curriculum

**But**: Still single-user. A professor can't:
- ❌ Upload syllabus + past papers for their class
- ❌ See aggregate class analytics
- ❌ Track which topics the whole batch is struggling with
- ❌ Manage student access by batch

**Phase 3 unlocks**: **Institute licenses** — a professor pays; their batch of 60 students gets access.

---

## Phase 3A: Supabase Auth Setup (Status: ✅ COMPLETED)

### Current State
Supabase Auth is now fully integrated using `@supabase/ssr`. Hardcoded `DEFAULT_USER_ID` ("temp-dev-user") has been removed across the core application. 

### Implementation Details (Completed)
- **SSR Support**: Using `createServerClient` and `createBrowserClient` from `@supabase/ssr`.
- **Middleware**: Route-level protection implemented in `middleware.ts`.
- **Auth UI**: Premium login and signup pages at `/auth/login` and `/auth/signup`.
- **Callback**: Dynamic redirect handling in `app/auth/callback/route.ts`.

---

#### 3A.1: Enable Supabase Auth
**File**: `lib/supabase-client.ts` (UPDATE)

```typescript
import { createClient } from "@supabase/supabase-js";
import { SessionContextProvider } from "@supabase/auth-helpers-react";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Auth hook for components
export function useSupabaseUser() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setUser(session.user);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => listener?.subscription.unsubscribe();
  }, []);

  return user;
}
```

**Checklist**:
- [ ] Ensure `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`
- [ ] Ensure `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`
- [ ] Test: `npm run dev` → should not throw auth errors
- **Time**: 2 hours

---

#### 3A.2: Create Auth Pages
**Files**:
- `app/auth/login/page.tsx` (NEW)
- `app/auth/signup/page.tsx` (NEW)
- `app/auth/callback/route.ts` (NEW)

```typescript
// app/auth/login/page.tsx
"use client";
import { supabase } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error) {
      router.push("/");
    } else {
      alert(error.message);
    }
  };

  return (
    <form onSubmit={handleLogin} className="auth-form">
      <h2>Login</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit">Sign In</button>
    </form>
  );
}
```

**Checklist**:
- [ ] Create login page
- [ ] Create signup page
- [ ] Test: Sign up → get confirmation email
- [ ] Test: Log in → redirects to home
- **Time**: 4-5 hours

---

#### 3A.3: Protect Routes
**File**: `lib/middleware.ts` (NEW)

```typescript
import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("sb-token")?.value;

  // Public routes (no auth needed)
  if (
    request.nextUrl.pathname.startsWith("/auth") ||
    request.nextUrl.pathname === "/"
  ) {
    return NextResponse.next();
  }

  // Protected routes
  if (!token) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/study/:path*", "/copilot/:path*"],
};
```

**Checklist**:
- [ ] Create middleware
- [ ] Test: Unauthenticated user → redirects to login
- [ ] Test: Authenticated user → can access dashboard
- **Time**: 2-3 hours

---

### Validation Checklist for Phase 3A
- [ ] Sign up → email confirmation works
- [ ] Log in with email/password → succeeds
- [ ] Unauthenticated user can't access `/dashboard`
- [ ] User ID in JWT matches Supabase `auth.users` table
- **Time to complete**: **8-10 hours**

---

## Phase 3B: Teacher Dashboard (Priority: 🟠 HIGH)

### What Teachers Need

#### 3B.1: Batch Management
**File**: `app/teacher/batches/page.tsx` (NEW)

```typescript
export default function BatchManagement() {
  const teacher = useSupabaseUser();
  const [batches, setBatches] = useState<Batch[]>([]);

  useEffect(() => {
    // Load teacher's batches from supabase
    supabase
      .from("teacher_batches")
      .select("*")
      .eq("teacher_id", teacher?.id)
      .then(({ data }) => setBatches(data || []));
  }, [teacher]);

  return (
    <div className="teacher-dashboard">
      <h1>My Batches</h1>
      <button onClick={() => setShowCreateBatch(true)}>+ New Batch</button>

      {batches.map((batch) => (
        <div key={batch.id} className="batch-card">
          <h3>{batch.name}</h3>
          <p>{batch.studentCount} students</p>
          <button onClick={() => navigate(`/teacher/batch/${batch.id}`)}>
            Manage
          </button>
        </div>
      ))}
    </div>
  );
}
```

**Checklist**:
- [ ] Create `teacher_batches` table in Supabase
- [ ] Create batch creation flow
- [ ] Display teacher's batches
- **Time**: 4-5 hours

---

#### 3B.2: Upload Syllabus + Past Papers
**File**: `app/teacher/batch/[id]/materials/page.tsx` (NEW)

```typescript
import { FileUpload } from "@/components/FileUpload";

export default function BatchMaterials({ params }) {
  return (
    <div className="materials-upload">
      <h2>Batch Materials for {params.id}</h2>

      <section>
        <h3>📄 Upload Syllabus</h3>
        <FileUpload
          onDocumentsChange={(docs) =>
            updateBatchMaterial(params.id, "syllabus", docs)
          }
          maxDocuments={1}
        />
      </section>

      <section>
        <h3>📑 Upload Past Papers (Last 5 Years)</h3>
        <FileUpload
          onDocumentsChange={(docs) =>
            updateBatchMaterial(params.id, "past_papers", docs)
          }
          maxDocuments={10}
        />
      </section>
    </div>
  );
}
```

**Checklist**:
- [ ] Create upload interface for teachers
- [ ] Store uploaded files in Supabase Storage
- [ ] Link materials to batch
- **Time**: 3-4 hours

---

#### 3B.3: Class Analytics Dashboard
**File**: `app/teacher/batch/[id]/analytics/page.tsx` (NEW)

```typescript
import { getClassWeaknessAnalysis } from "@/lib/teacher-analytics";

export default async function ClassAnalytics({ params }) {
  const classAnalytics = await getClassWeaknessAnalysis(params.id);

  return (
    <div className="class-analytics">
      <h2>Class Analytics: {params.id}</h2>

      {/* Class-wide weakness patterns */}
      <section>
        <h3>🚨 Topics the Batch is Struggling With</h3>
        <BarChart data={classAnalytics.weaknessByTopic} />
        {/* Shows: "89% of students struggling with DSA Trees" */}
      </section>

      {/* Performance vs past papers */}
      <section>
        <h3>📊 Performance vs Past Papers</h3>
        <LineChart data={classAnalytics.performanceTrend} />
      </section>

      {/* Student roster with individual retention scores */}
      <section>
        <h3>👥 Student Performance</h3>
        <StudentRosterTable
          students={classAnalytics.studentScores}
          onClickStudent={(id) => navigate(`/teacher/student/${id}`)}
        />
      </section>
    </div>
  );
}
```

**Checklist**:
- [ ] Create teacher analytics engine
- [ ] Query class-wide statistics from Supabase
- [ ] Display visualizations
- **Time**: 6-8 hours

---

### Validation Checklist for Phase 3B
- [ ] Teacher can create a batch
- [ ] Teacher can upload syllabus + past papers
- [ ] Class analytics load without errors
- [ ] Class weakness patterns match data
- **Time to complete**: **13-16 hours**

---

## Phase 3C: Stripe Integration & Licensing (Priority: 🟠 HIGH)

### Pricing Model

| Plan | Students | Price/Month | Features |
|------|----------|------------|----------|
| **Free** | 1 | $0 | 1 student, basic AI tutor |
| **Batch** | Up to 50 | $99 | Class analytics, PYQ analysis, SRS |
| **School** | Up to 500 | $499 | Multiple batches, teacher dashboard |
| **Enterprise** | Unlimited | Custom | Custom integrations, dedicated support |

### Implementation

#### 3C.1: Stripe Payments
**File**: `app/api/checkout/route.ts` (NEW)

```typescript
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const { plan, teacher_id } = await req.json();

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: `${plan} Plan` },
          unit_amount: PRICING[plan],
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    mode: "subscription",
    success_url: "https://yourapp.com/billing/success",
    cancel_url: "https://yourapp.com/billing/cancelled",
    client_reference_id: teacher_id,
  });

  return Response.json({ url: session.url });
}
```

**Checklist**:
- [ ] Set up Stripe account
- [ ] Add `STRIPE_SECRET_KEY` to `.env.local`
- [ ] Create checkout page at `/billing`
- [ ] Test payment flow in Stripe test mode
- **Time**: 4-5 hours

---

#### 3C.2: License Management
**File**: `lib/license-manager.ts` (NEW)

```typescript
export async function activateLicense(teacherId: string, plan: PricingPlan) {
  // Create license record in Supabase
  const { data } = await supabase
    .from("teacher_licenses")
    .insert({
      teacher_id: teacherId,
      plan,
      active_until: addMonths(new Date(), 1),
      stripe_subscription_id: subscriptionId,
    });

  return data;
}

export async function checkLicenseValid(teacherId: string) {
  const { data } = await supabase
    .from("teacher_licenses")
    .select("*")
    .eq("teacher_id", teacherId)
    .gt("active_until", new Date())
    .single();

  return !!data;
}
```

**Checklist**:
- [ ] Create `teacher_licenses` table
- [ ] Implement license validation logic
- [ ] Test: License expires → feature blocked
- **Time**: 3-4 hours

---

### Validation Checklist for Phase 3C
- [ ] Stripe checkout loads
- [ ] Payment succeeds in test mode
- [ ] License record created in Supabase
- [ ] Expired license blocks class analytics
- **Time to complete**: **7-10 hours**

---

## Phase 3 Summary

| Task | Time | Revenue Impact |
|------|------|-----------------|
| 3A: Supabase Auth | 8-10h | Enables user separation |
| 3B: Teacher Dashboard | 13-16h | Unlocks B2B segment |
| 3C: Stripe Integration | 7-10h | Enables payments |
| **Total** | **28-36h** | **Ready for launch** |

---

## GTM Strategy (Go-To-Market)

### Initial Targets
1. **GTU Faculty** — Start with 5 professors in DSA, DBMS, Algorithms
   - Approach: Direct outreach with free 3-month license
   - Value prop: "Know what your class is struggling with. Real-time."
   - Expected adoption: 30-40% (2-3 institutes)

2. **Entrance Exam Coaching Centers** — GATE/JAM prep
   - Approach: Bulk pricing for 50+ students
   - Value prop: "AI tutor that knows which topics appear in exams"
   - LTV: High (coaching centers spend $5-10K/year on tools)

3. **Self-Teaching Students** — Free tier → paid
   - Approach: Reddit/LinkedIn communities, free Tier 1
   - Value prop: "AI tutor that remembers you"
   - Conversion rate: 5-10% (low, but volume offsets)

### Revenue Projection (Conservative)
| Segment | # Institutes | Avg Price | Monthly | Annual |
|---------|-------------|----------|---------|---------|
| GTU Faculties | 3 | $99 | $297 | $3,564 |
| Coaching Centers | 5 | $199 (bulk) | $995 | $11,940 |
| Individual Tier 2 | 50 | $15 | $750 | $9,000 |
| **Total Year 1** | — | — | **$2,042** | **$24,504** |

---

## Launch Checklist

- [ ] All Phase 2 features working
- [ ] Auth system tested
- [ ] Teacher dashboard functional
- [ ] First cohort of 10 teachers on free trial
- [ ] Legal: ToS, Privacy Policy, Data Processing Agreement (DPA)
- [ ] Support: Docs + email support setup
- [ ] Monitoring: Error tracking (Sentry), usage analytics

---

## Post-Launch: Phase 4 (Long-term)

- [ ] Multi-institute admin dashboard
- [ ] AI-powered resource recommendations (books, videos)
- [ ] Integration with institute LMS (Blackboard, Moodle)
- [ ] Mobile app
- [ ] Community marketplace of notes/materials

---

## Dependencies

Phase 3 **requires** Phase 2 to be complete:
- ✅ User profile system needed for auth
- ✅ Dashboard needed for teacher analytics
- ✅ PYQ analysis enables unique value prop

**Do not start Phase 3 until Phase 2 is fully validated.**

---

## Questions to Answer Before Launch

1. **Data Privacy**: Where will student data be stored post-acquisition? (India-only? EU-compliant?)
2. **Integration**: Will you integrate with institute email? (GTU SSO)
3. **Content Rights**: Who owns the PYQ analysis? Can you publish insights?
4. **Support SLA**: What's the expected response time for teacher support?

---

See `PHASE-0-COMPLETE.md`, `PHASE-2-ROADMAP.md` for previous phases.
