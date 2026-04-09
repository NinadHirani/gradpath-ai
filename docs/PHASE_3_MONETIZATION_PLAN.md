# Phase 3: Multi-Tier Monetization Plan

**Status**: Planning → Implementation  
**Timeline**: 9 days  
**Branch**: `blackboxai/enhancement-suggestions`  
**Updated**: 2026-04-09

---

## 🎯 Revenue Model Overview

### The Four Revenue Streams

#### 1. Free Tier (Credit-Based Freemium)
- **Price**: Free forever
- **Daily Limits** (reset at midnight UTC):
  - Chat messages: **5 per day**
  - Document uploads: **2 per day**
  - Roadmap generations: **1 per day**
  - SRS reviews: **Unlimited** (engagement driver)
- **Target**: Convert 5-10% to premium
- **Projected ARPU**: ₹200-300/month from paying users

#### 2. Premium Student Subscription
- **Price**: ₹99/month or ₹999/year (equivalent ₹83/month)
- **Features**:
  - Unlimited chat messages
  - Unlimited document uploads & analysis
  - Unlimited roadmap generation
  - Advanced analytics (weak area trends, velocity graphs)
  - PDF export (progress reports)
  - Priority support (24h response)
- **Target**: 500-1000 paying students Year 1
- **Projected Revenue**: ₹6-12L/year

#### 3. Institute License (B2B Teacher Bulk)
- **Price**: ₹500-1000 per student/year
- **Features**:
  - All students get **Premium tier included**
  - Teacher account + class management
  - Batch curriculum upload
  - Batch analytics (aggregate weakness patterns)
  - Student progress tracking
- **Target**: 5-10 GTU colleges × 500 students = ₹25-50L/year
- **Example**: GTU College pays ₹2.5L for 500 students (all get unlimited access)

#### 4. Recruiter Platform (B2B2C)
- **Price**: ₹5000-50000/month per recruiter subscription
- **Features**:
  - Post job openings (filtered by skills: DSA, DBMS, Networks)
  - Browse anonymized student profiles (opt-in sharing)
  - Skill-based matching
  - Applicant tracking + messaging
- **Target**: 10-20 active recruiters
- **Projected Revenue**: ₹10-20L/year (₹15k/month average × 15 recruiters × 12)

### Total Projected Year 1 Revenue
```
Premium students:    500 × ₹1200/year =  ₹6L
Institute licenses:  5 colleges × ₹2.5L = ₹12.5L
Recruiter platform:  15 × ₹180k/year  = ₹27L
─────────────────────────────────────────
TOTAL:                            ₹45.5L (~$54k USD)
```

---

## 📋 Database Schema Changes

### New Tables

#### 1. `profiles` - User roles & subscriptions
```sql
CREATE TABLE profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT UNIQUE,
  role ENUM('student', 'teacher', 'recruiter', 'admin') DEFAULT 'student',
  subscription_tier ENUM('free', 'premium', 'pro') DEFAULT 'free',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

#### 2. `user_credits` - Daily credit tracking
```sql
CREATE TABLE user_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(user_id),
  date DATE DEFAULT CURRENT_DATE,
  chat_messages_used INT DEFAULT 0,
  documents_uploaded INT DEFAULT 0,
  roadmaps_generated INT DEFAULT 0,
  reset_at TIMESTAMP DEFAULT (CURRENT_DATE + INTERVAL '1 day'),
  UNIQUE(user_id, date)
);
```

#### 3. `subscriptions` - Paid subscriptions
```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(user_id),
  tier ENUM('premium', 'pro') NOT NULL,
  status ENUM('active', 'cancelled', 'expired') DEFAULT 'active',
  billing_cycle ENUM('monthly', 'annual') NOT NULL,
  started_at TIMESTAMP DEFAULT now(),
  expires_at TIMESTAMP NOT NULL,
  razorpay_subscription_id TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

#### 4. `recruiter_jobs` - Job postings
```sql
CREATE TABLE recruiter_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id UUID NOT NULL REFERENCES profiles(user_id),
  title VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  required_skills TEXT[] NOT NULL,  -- e.g. ["DSA", "DBMS", "Systems Design"]
  description TEXT NOT NULL,
  posted_at TIMESTAMP DEFAULT now(),
  expires_at TIMESTAMP NOT NULL,
  status ENUM('active', 'closed') DEFAULT 'active'
);
```

#### 5. `recruiter_applications` - Student applications
```sql
CREATE TABLE recruiter_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES recruiter_jobs(id),
  student_id UUID NOT NULL REFERENCES profiles(user_id),
  applied_at TIMESTAMP DEFAULT now(),
  status ENUM('new', 'reviewed', 'rejected') DEFAULT 'new'
);
```

#### 6. `teacher_classes` - Class management (from original Phase 3)
```sql
CREATE TABLE teacher_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES profiles(user_id),
  name VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

#### 7. `class_enrollments` - Student enrollment
```sql
CREATE TABLE class_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(user_id),
  class_id UUID NOT NULL REFERENCES teacher_classes(id),
  enrolled_at TIMESTAMP DEFAULT now(),
  UNIQUE(student_id, class_id)
);
```

---

## 🔑 Key Features by Tier

| Feature | Free | Premium | Pro (Institute) | Recruiter |
|---------|------|---------|-----------------|-----------|
| Chat messages/day | 5 | ∞ | ∞ | N/A |
| Document uploads/day | 2 | ∞ | ∞ | N/A |
| Roadmaps/day | 1 | ∞ | ∞ | N/A |
| Advanced analytics | ✗ | ✓ | ✓ | ✓ |
| PDF export | ✗ | ✓ | ✓ | ✗ |
| Class management | ✗ | ✗ | ✓ | ✗ |
| View student profiles | ✗ | ✗ | ✓ (own classes) | ✓ (opt-in) |
| Post jobs | ✗ | ✗ | ✗ | ✓ |
| Browse candidates | ✗ | ✗ | ✗ | ✓ |

---

## 📅 Implementation Timeline

### Day 1: Database Schema
- Create new tables in Supabase
- Set up RLS policies by role
- Create indexes for performance

### Days 2-3: Credits Middleware
- Build `lib/credits-system.ts` (credit checking + deduction)
- Build `lib/subscription-system.ts` (tier validation)
- Add paywall UI component
- Update `/api/chat` to enforce credits

### Days 4-5: Auth + Payment
- Create signup/login pages with role selection
- Integrate Razorpay for subscription checkout
- Create pricing page
- Build subscription management API

### Days 6-7: Teacher Dashboard
- Build class management pages
- Curriculum upload + analysis
- Batch analytics dashboard
- Student progress tracking

### Day 8: Recruiter Dashboard
- Job posting interface
- Candidate browsing (skill-based filtering)
- Application tracking

### Day 9: Feature Gating + Testing
- Complete paywall across all features
- Test all 4 payment flows
- Subscription enforcement
- End-to-end testing

---

## 🚀 Success Metrics

✅ Free tier credit limits enforced  
✅ Premium subscribers get unlimited access  
✅ Institute licenses bulk-enroll students  
✅ Recruiters can post jobs + find candidates  
✅ All tier-specific features gated  
✅ Zero payment failures  
✅ RLS policies prevent data leakage  

---

## 📚 Related Documentation

- `PHASE_3_DATABASE_SCHEMA.md` - Detailed SQL migrations
- `PHASE_3_CREDITS_SYSTEM.md` - Credit system implementation
- `PHASE_3_API_ROUTES.md` - API endpoint specifications
- `PHASE_3_SUBSCRIPTION_TIERS.md` - Tier configuration & validation
