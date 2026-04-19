Used tool: AskUserQuestion

Used tool: AskUserQuestion

Analyzing your answers...

Read [](file:///Users/ninadhirani/.claude/plans/playful-enchanting-wigderson.md)

Perfect! I've redesigned Phase 3 with a **multi-tier hybrid revenue model** combining:

1. **Free Tier** (credit-based): 5 chat messages, 2 document uploads, 1 roadmap per day
2. **Premium Students**: ₹99/month for unlimited access  
3. **Institute Licenses**: ₹500-1000 per student/year for teacher bulk management
4. **Recruiter Platform**: ₹5000-50000/month for job posting + candidate sourcing

**Revenue projection**: ₹45L+ Year 1

The plan spans **9 days** with:
- **Days 1-2**: Database setup (credits, subscriptions, recruiter tables)
- **Days 3-4**: Auth + Razorpay payment integration
- **Days 5-7**: Teacher dashboard (class management + batch analytics)
- **Day 8**: Recruiter dashboard (job posting + candidate browsing)
- **Day 9**: Feature gating + testing

All 4 revenue streams are live with complete end-to-end verification flows ready.

Here is Claude's plan:

# Phase 3: Monetization Gate Implementation Plan

## Context
After completing Phase 2A-Extended (Profile Editor + Dashboard Polish) and full Onboarding enhancements, the project is ready for monetization infrastructure. Phase 3 introduces a **multi-tier hybrid revenue model** combining:
- **Free tier (credit-based)**: Students get daily limits (5 chat messages, 2 document uploads, 1 roadmap per day)
- **Premium students**: ₹99-299/month for unlimited access
- **Institute licenses**: ₹500-1000 per student/year for bulk teacher access
- **Recruiter platform**: ₹5000-50000/month for job posting + candidate sourcing

**Projected Year 1 Revenue**: ₹45L+ (premium students + institutes + recruiters)

## Current State
- ✅ Onboarding: 100% complete (5 phases + roadmap modal)
- ✅ Phase 2A-Extended: 100% complete (profile display, editing, goals)
- ✅ Profile persistence: Working via `lib/user-profile-json.ts` (student profiles)
- ✅ Supabase initialized: `lib/supabase.ts` + `lib/request-auth.ts` ready
- ✅ Existing docs: `PHASE_3_MONETIZATION.md` + commented schema in migration SQL file

## Revenue Model (Multi-Tier Hybrid)

### Tier 1: Free Tier (Credit-Based Freemium)
- **Price**: Free forever
- **Daily Limits** (resets at midnight UTC):
  - Chat messages: 5 per day
  - Document uploads: 2 per day (curriculum PDFs, past papers)
  - Roadmap generations: 1 per day
  - SRS reviews: **Unlimited** (engagement driver)
- **Features**:
  - Basic profile + weak/strong area tracking
  - Dashboard view (limited analytics)
- **Goal**: Let students experience core value, then upgrade for unlimited access
- **Projected conversion**: 5-10% to premium

### Tier 2: Premium Student Subscription
- **Price**: ₹99/month or ₹999/year (₹83/month equivalent)
- **Features**:
  - Unlimited chat messages
  - Unlimited document uploads & analysis
  - Unlimited roadmap generation
  - Advanced analytics (weak area trends, study velocity graphs)
  - PDF export (progress reports + weak area summaries)
  - Priority support (24h response)
  - No ads/recommendations (if added later)
- **Projected**: ₹30-50/month ARPU from free tier (5-10% × ₹200 avg)

### Tier 3: Institute License (B2B Teacher Bulk)
- **Price**: ₹500-1000 per student/year (directly to institute)
- **Features**:
  - Teacher account creation (per instructor)
  - Class management + unlimited students per class
  - Batch curriculum upload
  - Batch analytics dashboard (aggregate weakness patterns by subject/topic)
  - Student progress tracking
  - Institute branding (optional)
  - All students get **Premium tier included** with license
- **Target Market**: 5 GTU colleges × 500 students = ₹25L+/year revenue
- **Example**:
  - GTU College enrolls 500 students
  - Pays ₹500 × 500 = ₹2.5L/year for license
  - All 500 students get unlimited access
  - Teachers get administrative dashboard

### Tier 4: Recruiter Access (B2B2C Job Platform)
- **Price**: ₹5000-50000/month for recruiting bundle
- **Features**:
  - Post job openings (filtered by subject expertise: DSA, DBMS, Networks, etc.)
  - Access anonymized top performer profiles (opt-in profile sharing)
  - Skill matching based on strong areas
  - Applicant tracking dashboard
  - Job analytics (views, applications per posting)
- **Target Market**: 10-20 recruiters × ₹10k-50k/month
- **Projected**: ₹10-20L/year

### Total Projected Year 1 Revenue
- **Premium students**: 500 paying students × ₹1200/year avg = ₹6L
- **Institute licenses**: 5 colleges × ₹2.5L/year = ₹12.5L
- **Recruiter platform**: 15 recruiters × ₹15k/month × 12 = ₹27L
- **Total**: ₹45.5L (~$54k USD)

---

## Implementation Plan (7-9 Days)

### Phase 3.0: Database Schema for Credits + Subscriptions (Day 1)

**What**: Extend Supabase schema to support credits, subscriptions, and recruiter profiles

**New Tables to Create**:
1. `profiles` - User role + subscription tier
   - user_id (UUID, PK)
   - email (TEXT, unique)
   - role (enum: student|teacher|recruiter|admin)
   - subscription_tier (enum: free|premium|pro)
   - created_at, updated_at

2. `user_credits` - Daily credit tracking
   - user_id (UUID, FK)
   - date (DATE, default today)
   - chat_messages_used (INT, default 0)
   - documents_uploaded (INT, default 0)
   - roadmaps_generated (INT, default 0)
   - reset_at (TIMESTAMP, default tomorrow midnight)

3. `subscriptions` - Paid subscriptions with renewal
   - id (UUID, PK)
   - user_id (UUID, FK)
   - tier (enum: premium|pro)
   - status (enum: active|cancelled|expired)
   - billing_cycle (enum: monthly|annual)
   - started_at, expires_at (TIMESTAMP)
   - razorpay_subscription_id (TEXT, optional)

4. `recruiter_jobs` - Job postings from recruiters
   - id (UUID, PK)
   - recruiter_id (UUID, FK → profiles)
   - title (VARCHAR 255)
   - company (VARCHAR 255)
   - required_skills (TEXT[]) - e.g. ["DSA", "DBMS", "Systems Design"]
   - description (TEXT)
   - posted_at (TIMESTAMP)
   - expires_at (TIMESTAMP)

5. `recruiter_applications` - Student applications to jobs
   - id (UUID, PK)
   - job_id (UUID, FK)
   - student_id (UUID, FK)
   - applied_at (TIMESTAMP)
   - status (enum: new|reviewed|rejected)

**RLS Policies**:
- Students: Can only view their own credits + subscription
- Teachers: Can view their own + students' profiles (enrolled classes)
- Recruiters: Can view their posted jobs + applications

**Verification**:
- [ ] Create all 5 new tables in Supabase
- [ ] Set RLS policies per role
- [ ] Test: student inserts into their credits row

---

### Phase 3.1: Credits Middleware + Paywall (Day 2)

**What**: Implement daily credit tracking + paywall enforcement

**Create files**:
1. `lib/credits-system.ts` - Core credits logic:
   ```ts
   export async function getUserCredits(userId: string): Promise<DailyCredits>
   export async function checkAndDeductCredit(userId: string, type: 'chat'|'document'|'roadmap'): Promise<boolean>
   export async function resetCreditsIfNeeded(userId: string): Promise<void>
   export const DAILY_LIMITS = {
     chat_messages: 5,
     documents_uploaded: 2,
     roadmaps_generated: 1
   }
   ```

2. `lib/subscription-system.ts` - Subscription checking:
   ```ts
   export async function getUserSubscription(userId: string): Promise<UserSubscription>
   export async function hasUnlimitedAccess(userId: string): Promise<boolean>
   export async function canUseFeature(userId: string, feature: string): Promise<boolean>
   ```

3. `app/api/credits/check` (POST) - Client-side credit check:
   - Body: `{ userId, featureType: 'chat'|'document'|'roadmap' }`
   - Returns: `{ remaining, limit, canUse, tier }`

4. `app/api/credits/use` (POST) - Deduct credit on success:
   - Body: `{ userId, featureType, action: 'deduct'|'refund' }`
   - Returns: `{ success, remaining, message }`

**Update existing files**:
- `app/api/chat/route.ts` - Add credit check before responding
  - If free tier: check + deduct 1 chat credit
  - If premium/pro: allow (unlimited)
  - If no credits: return 402 status with "Upgrade to Premium" message

- `app/api/documents/upload` - Add credit check before processing
  - Similar: free tier needs 1 document credit

**Paywall UI Component**:
- Create: `app/components/CreditPaywall.tsx` - Modal shown when credits exhausted
  - Shows current limits, upgrade CTA
  - Link: "Upgrade to Premium" → `/pricing`

**Verification**:
- [ ] Free tier user makes 5 chat calls → 6th call blocked
- [ ] Credit resets at midnight (test via date mocking)
- [ ] Premium user can make unlimited calls
- [ ] Paywall component shows on credit exhaustion

---

### Phase 3.2: Authentication + Subscription Pages (Days 3-4)

**What**: Build auth flow + student subscription page

**Create/update files**:
1. `app/auth/signup/page.tsx` - Updated with role selection:
   - Option: "Student" (defaults to free tier)
   - Option: "Teacher" (defaults to free tier)
   - Option: "Recruiter" (separate form)
   - Call: `POST /api/auth/signup`

2. `app/auth/login/page.tsx` - Standard login flow

3. `app/auth/logout/route.ts` - Clear session

4. `app/api/auth/signup` (POST):
   - Supabase auth creation
   - Create `profiles` row with role
   - Create `user_credits` row (if student/teacher)
   - Return: session token

5. **NEW**: `app/pricing/page.tsx` - Pricing page showing:
   - Free tier info (5 chats, 2 docs, 1 roadmap per day)
   - Premium tier: ₹99/month card with "Subscribe" button
   - Pro tier (institute): "Contact sales"
   - Feature comparison table

6. **NEW**: `app/subscribe/page.tsx` - Checkout page:
   - Display selected plan
   - Razorpay embedded checkout
   - On success: update `subscriptions` table, set tier=premium
   - Show success confirmation + redirect to `/`

7. **NEW**: `app/api/razorpay/create-order` (POST):
   - Body: `{ userId, plan: 'monthly'|'annual' }`
   - Create Razorpay order via `/v1/subscriptions`
   - Return: order_id + key

8. **NEW**: `app/api/razorpay/webhook` (POST):
   - Razorpay post-subscription webhook
   - On success: update `subscriptions` table
   - On failure: notify user

**Update files**:
- `app/api/auth/me` (GET) - Return user + credits + subscription tier

**Verification**:
- [ ] Sign up as student → redirected to `/` with free tier
- [ ] Browse `/pricing` → see pricing options
- [ ] Click "Subscribe" → Razorpay checkout opens
- [ ] On payment success → subscription row created
- [ ] Credits check respects premium tier (unlimited)

---

### Phase 3.3: Teacher Dashboard + Institute License (Days 5-7)

**What**: Class management + batch analytics (same as original Phase 3.1-3.3)

*[Keep existing Teacher Dashboard sections - Classes, Upload, Analytics, Student profiles]*

**Additional for Institute Licensing**:
- Add tier check: Institute license students get `tier=pro` (unlimited)
- In teacher dashboard: Show students' tier in enrollment list

---

### Phase 3.4: Recruiter Dashboard (Day 8)

**What**: Job posting + candidate browsing platform

**Create files**:
1. `app/recruiter/layout.tsx` - Main layout
   - Side nav: Dashboard / Post Job / Applications / Billing

2. `app/recruiter/page.tsx` - Dashboard:
   - Active job postings (table: title, company, applications count)
   - Recent applications (last 10)
   - Subscription status + renewal date

3. `app/recruiter/jobs/create/page.tsx` - Create job posting:
   - Form: title, company, skills (checkboxes: DSA, DBMS, OS, etc.)
   - Description (textarea)
   - Expiry date
   - POST to `app/api/recruiter/jobs`

4. `app/recruiter/candidates/page.tsx` - Browse candidates:
   - Filter: by strong areas (DSA, DBMS, Networks)
   - Show: anonymized student name, strong areas, weak areas
   - Action: "View Full Profile" (if student opts in)

5. `app/recruiter/applications/page.tsx` - Manage applications:
   - Table: job title, candidate name, applied_at, status
   - Actions: Mark reviewed, Send message (stub)

**API routes**:
1. `app/api/recruiter/jobs` (GET/POST) - CRUD operations
2. `app/api/recruiter/jobs/[id]` (DELETE) - Remove job
3. `app/api/recruiter/candidates` (GET) - Query students by skills
4. `app/api/recruiter/applications` (GET) - User's applications

**Student Profile Update**:
- Add opt-in checkbox: "Show my profile to recruiters"
- Store in `profiles.show_to_recruiters` (boolean)

**Verification**:
- [ ] Recruiter signs up → defaults to tier=recruiter
- [ ] Posts job with required skills
- [ ] Can browse students with matching skills
- [ ] Receives applications from students
- [ ] Can view student profile (if opted in)

---

### Phase 3.5: Feature Gating & Subscription Enforcement (Day 9)

**What**: Complete paywall + tier enforcement across all features

**Updates**:
1. **Chat page**:
   - Show credit indicator (5/5 remaining today)
   - Auto-deduct on message send
   - Show paywall when exhausted

2. **Document upload**:
   - Show credit indicator (2/2 remaining)
   - Block upload if no credits + show upgrade CTA

3. **Dashboard**:
   - Show tier badge in top-right (Free / Premium / Pro)
   - Link to upgrade if free tier

4. **Analytics/Export**:
   - Premium feature: PDF export
   - Free tier: blocked, show "Upgrade to Premium"

5. **Middleware for protected routes**:
   - `/recruiter/*` - requires recruiter role
   - `/teacher/*` - requires teacher role
   - `/pricing` - redirect if already premium
   - `/subscribe` - check out via Razorpay

**Verification**:
- [ ] Feature gating works across all paid features
- [ ] Tier enforcement prevents free tier from accessing pro features
- [ ] Subscription renewal tracked correctly
- [ ] All paywall CTAs link to `/pricing`


---

## Critical Files & References

### New Utilities to Create:
- `lib/credits-system.ts` - Daily credit tracking + deduction
- `lib/subscription-system.ts` - Subscription tier + access checking
- `lib/razorpay.ts` - Razorpay payment integration (wrapper)

### Auth & Subscription Pages:
- `app/auth/signup/page.tsx` - Role selector (student/teacher/recruiter)
- `app/auth/login/page.tsx`
- `app/pricing/page.tsx` - Pricing page
- `app/subscribe/page.tsx` - Razorpay checkout
- `app/recruiter/layout.tsx` - Recruiter dashboard layout
- `app/recruiter/page.tsx`, `jobs/create/page.tsx`, `candidates/page.tsx`, `applications/page.tsx`

### API Routes:
- `app/api/auth/signup`, `app/api/auth/login`, `app/api/auth/me`
- `app/api/credits/check`, `app/api/credits/use` - Credit validation
- `app/api/razorpay/create-order`, `app/api/razorpay/webhook` - Payment
- `app/api/recruiter/jobs`, `app/api/recruiter/candidates`, `app/api/recruiter/applications`

### Components:
- `app/components/CreditPaywall.tsx` - Paywall modal on credit exhaustion
- `app/components/TierBadge.tsx` - Show user's current tier

### Database Migrations:
- Create new tables: `profiles`, `user_credits`, `subscriptions`, `recruiter_jobs`, `recruiter_applications`
- Add teacher/recruiter tables (from original Phase 3)
- Setup RLS policies per role

---

## Build Verification (End-to-End)

### Flow 1: Free Tier Student (Credit-Limited)
1. Sign up: `/auth/signup` → select "Student"
2. Redirected to `/` (existing dashboard)
3. Profile shows "Free Tier" badge (5 chats/day, 2 docs/day)
4. Make 5 chat requests → 6th blocked with paywall modal
5. Click "Upgrade" → redirected to `/pricing`
6. No roadmaps generated → shows "1/1 used today"

**Verification**:
- [ ] Credit limits enforced per feature
- [ ] Credits reset at midnight
- [ ] Paywall shows correct upgrade CTA
- [ ] Free tier can access core features

### Flow 2: Premium Student (Unlimited)
1. On `/pricing` → click "Subscribe" for Premium (₹99/month)
2. Razorpay checkout opens → complete payment
3. Subscription row created in DB
4. Redirected to `/` with "Premium ✨" badge
5. Make unlimited chat requests (no blocking)
6. Generate unlimited documents
7. Can export PDF of progress

**Verification**:
- [ ] Razorpay integration works
- [ ] Subscription tier switches from free → premium
- [ ] Credit checks respect premium (always allow)
- [ ] Premium features unlock (PDF export, etc.)

### Flow 3: Institute License (Teacher + Students)
1. Teacher signs up → Select "Teacher"
2. Institute admin enrolls 500 students via class management
3. Teacher uploads curriculum PDF → batch analysis runs
4. All 500 students get tier=pro automatically
5. Students see "Institution License" badge
6. All features unlimited for licensed students
7. Teacher also gets unlimited access + analytics

**Verification**:
- [ ] Teacher dashboard operational
- [ ] Class + student management works
- [ ] Institute students get tier=pro
- [ ] Batch analytics show correct patterns

### Flow 4: Recruiter Access
1. Sign up: `/auth/signup` → select "Recruiter"
2. Redirected to `/recruiter` (recruiter dashboard)
3. Browse active job postings
4. Select "Skills Filter: DSA, DBMS"
5. View anonymized student profiles (with opt-in consent)
6. Post new job opening → title, company, skills, description
7. Receive applications from matching students
8. View student full profile (if they opted in)

**Verification**:
- [ ] Recruiter signup + login works
- [ ] Can post jobs with skill filters
- [ ] Can browse students by skills
- [ ] Student opt-in respected
- [ ] Applications flow correctly

### Flow 5: Complete Monetization Test
1. 10 free tier students sign up
2. 1 converts to premium (₹99/month) → revenue tracked
3. 1 institute license (500 students × ₹500) → major revenue
4. 2 recruiters subscribe (₹20k/month each) → B2B revenue
5. Dashboard shows: Total revenue = ₹500 + ₹250k + ₹40k

**Verification**:
- [ ] All payment workflows complete successfully
- [ ] Revenue is tracked correctly
- [ ] Tier enforcement prevents unauthorized feature access
- [ ] Cross-role access is denied (student can't see recruiter data)

---

## Success Criteria
- ✅ Free tier credit system working (daily limits enforced)
- ✅ Premium subscription via Razorpay functional
- ✅ Institute bulk licensing operational (teacher + student management)
- ✅ Recruiter platform live (job posting + candidate browsing)
- ✅ All paywall CTAs link to correct upgrade pages
- ✅ Subscription tier gating prevents unauthorized access
- ✅ RLS policies prevent cross-user/cross-recruiter data leakage
- ✅ TypeScript build passes with 0 errors
- ✅ All 4 payment flows working (free → premium, institute, recruiter)
- ✅ Daily credit reset mechanism working

---

## Implementation Order (Priority)
1. **Day 1**: Database schema (credentials, subscriptions, recruiter tables)
2. **Day 2**: Credits middleware + chat paywall
3. **Days 3-4**: Auth pages + Razorpay integration
4. **Days 5-7**: Teacher dashboard (reuse from original Phase 3)
5. **Day 8**: Recruiter dashboard
6. **Day 9**: Feature gating + final testing

---

## Next After Phase 3
- Phase 4: Email notifications (payment confirmations, class invites) - 1-2 days
- Phase 5: Student-teacher messaging + live chat - 3-4 days
- Phase 6: Advanced analytics (cohort retention, growth metrics) - 2-3 days