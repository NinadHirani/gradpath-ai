# Phase 3: API Routes Specification

**Component**: Subscription, auth, recruiter, and teacher APIs  
**Status**: Ready to implement

---

## Authentication Routes

### POST /api/auth/signup

Create new user account with role selection.

**Request**:
```json
{
  "email": "student@example.com",
  "password": "secure_password",
  "role": "student" // "student" | "teacher" | "recruiter"
}
```

**Response (201)**:
```json
{
  "user_id": "uuid",
  "email": "student@example.com",
  "role": "student",
  "subscription_tier": "free",
  "access_token": "jwt_token"
}
```

**Implementation**:
1. Create Supabase auth user
2. Create `profiles` row with role + tier
3. Create `user_credits` row (if student/teacher)
4. Return session + user info

---

### POST /api/auth/login

Authenticate user.

**Request**:
```json
{
  "email": "student@example.com",
  "password": "secure_password"
}
```

**Response (200)**:
```json
{
  "user_id": "uuid",
  "email": "student@example.com",
  "role": "student",
  "subscription_tier": "free",
  "access_token": "jwt_token"
}
```

---

### GET /api/auth/me

Get current user profile (requires auth).

**Response (200)**:
```json
{
  "user_id": "uuid",
  "email": "student@example.com",
  "role": "student",
  "subscription_tier": "free",
  "subscription": {
    "status": "active",
    "expires_at": "2026-05-09T00:00:00Z"
  }
}
```

---

### POST /api/auth/logout

Clear session (no parameters needed).

**Response (200)**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## Subscription Routes

### GET /api/subscriptions/plans

List available subscription plans.

**Response (200)**:
```json
{
  "plans": [
    {
      "id": "premium_monthly",
      "name": "Premium",
      "price": 99,
      "currency": "INR",
      "billing_cycle": "monthly",
      "features": [
        "Unlimited chat messages",
        "Unlimited document uploads",
        "Unlimited roadmaps",
        "Advanced analytics",
        "PDF export"
      ]
    },
    {
      "id": "premium_annual",
      "name": "Premium Annual",
      "price": 999,
      "currency": "INR",
      "billing_cycle": "annual",
      "discount_percent": 15
    }
  ]
}
```

---

### POST /api/razorpay/create-order

Create Razorpay subscription for student premium.

**Request**:
```json
{
  "plan_id": "premium_monthly",  // "premium_monthly" | "premium_annual"
  "quantity": 1
}
```

**Response (200)**:
```json
{
  "razorpay_key_id": "rzp_live_xxx",
  "subscription_id": "sub_xxx",
  "total_amount": 9900,  // in paise
  "currency": "INR"
}
```

**Implementation**:
1. Validate plan_id
2. Call Razorpay `/v1/subscriptions` API
3. Store razorpay_subscription_id locally
4. Return keys for client-side checkout

---

### POST /api/razorpay/webhook

Receive Razorpay subscription status updates.

**Webhook Body** (from Razorpay):
```json
{
  "entity": "subscription",
  "id": "sub_xxx",
  "status": "active",  // or: halted, completed, cancelled
  "start_at": 1234567890,
  "end_at": 1234567890
}
```

**Implementation**:
1. Verify webhook signature
2. Parse subscription status
3. Update `subscriptions` table with Razorpay ID
4. Update `profiles.subscription_tier` to 'premium'
5. Return 200 OK

---

### GET /api/subscriptions/current

Get current user's active subscription.

**Response (200)**:
```json
{
  "active": true,
  "tier": "premium",
  "billing_cycle": "monthly",
  "started_at": "2026-04-09T00:00:00Z",
  "expires_at": "2026-05-09T00:00:00Z",
  "renewal_date": "2026-05-09",
  "payment_method": "razorpay"
}
```

---

## Teacher/Institute Routes

### GET /api/teacher/classes

List teacher's classes.

**Query Params**:
- `page` (optional): pagination (default: 1)
- `limit` (optional): results per page (default: 10)

**Response (200)**:
```json
{
  "classes": [
    {
      "id": "uuid",
      "name": "Data Structures",
      "subject": "CS",
      "student_count": 45,
      "created_at": "2026-04-01T00:00:00Z"
    }
  ],
  "total": 3,
  "page": 1
}
```

---

### POST /api/teacher/classes

Create new class.

**Request**:
```json
{
  "name": "Data Structures",
  "subject": "CS",
  "description": "DSA course for GTU engineering"
}
```

**Response (201)**:
```json
{
  "id": "uuid",
  "name": "Data Structures",
  "subject": "CS",
  "created_at": "2026-04-09T00:00:00Z"
}
```

**Validation**:
- Free tier: max 1 class → reject with "Upgrade to Pro"
- Pro tier: unlimited classes

---

### DELETE /api/teacher/classes/:id

Delete class by ID.

**Response (200)**:
```json
{
  "success": true,
  "message": "Class deleted"
}
```

---

### GET /api/teacher/students

List all students in teacher's classes.

**Response (200)**:
```json
{
  "students": [
    {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "weak_areas": ["DSA", "Recursion"],
      "strong_areas": ["Arrays"],
      "enrollment_date": "2026-04-01T00:00:00Z",
      "class_id": "uuid"
    }
  ],
  "total": 45
}
```

---

### GET /api/teacher/analytics

Get batch weakness analytics for all teacher's students.

**Response (200)**:
```json
{
  "top_weak_areas": [
    { "topic": "Recursion", "student_count": 34 },
    { "topic": "Trees", "student_count": 28 },
    { "topic": "Graphs", "student_count": 22 }
  ],
  "total_students": 45,
  "average_weak_areas_per_student": 2.3
}
```

---

### POST /api/teacher/curriculum/upload

Upload curriculum PDF for analysis.

**Request** (multipart/form-data):
- `file`: PDF file
- `class_id`: UUID of class

**Response (200)**:
```json
{
  "file_url": "s3://curriculum/file.pdf",
  "analysis": {
    "topics": ["DSA", "Trees", "Graphs"],
    "estimated_hours": 40,
    "difficulty_level": "intermediate"
  }
}
```

---

## Recruiter Routes

### POST /api/recruiter/jobs

Create job posting.

**Request**:
```json
{
  "title": "Software Engineer",
  "company": "TechCorp",
  "required_skills": ["DSA", "DBMS", "Systems Design"],
  "description": "Join our growing engineering team...",
  "expires_at": "2026-05-09T00:00:00Z"
}
```

**Response (201)**:
```json
{
  "id": "uuid",
  "title": "Software Engineer",
  "company": "TechCorp",
  "posted_at": "2026-04-09T00:00:00Z",
  "expires_at": "2026-05-09T00:00:00Z"
}
```

---

### GET /api/recruiter/jobs

List recruiter's active job postings.

**Response (200)**:
```json
{
  "jobs": [
    {
      "id": "uuid",
      "title": "Software Engineer",
      "company": "TechCorp",
      "skills": ["DSA", "DBMS"],
      "application_count": 12,
      "posted_at": "2026-04-09T00:00:00Z"
    }
  ],
  "total": 3
}
```

---

### GET /api/recruiter/candidates

Browse candidates matching job skills.

**Query Params**:
- `skills`: comma-separated skills (e.g., `skills=DSA,DBMS`)
- `page`: pagination (default: 1)

**Response (200)**:
```json
{
  "candidates": [
    {
      "id": "uuid",
      "name": "Anonymous Student #1234",
      "strong_areas": ["DSA", "DBMS", "Systems Design"],
      "weak_areas": ["Networking"],
      "match_score": 0.95,
      "opted_in": true  // Can view full profile
    }
  ],
  "total": 42,
  "page": 1
}
```

---

### GET /api/recruiter/candidates/:id

Get candidate full profile (if opted in).

**Response (200)**:
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "strong_areas": ["DSA", "DBMS"],
  "weak_areas": ["Networking"],
  "recent_topics": ["Binary Trees", "Database Indexing"],
  "study_velocity": "High - 2-3 topics/week"
}
```

---

### POST /api/recruiter/applications/:job_id

Submit application on behalf of student (auto-applied when student clicks "Apply").

**Implementation**: 
- Create row in `recruiter_applications` table
- Send notification to recruiter

---

## Credit Routes

### POST /api/credits/check

Check if user can perform action.

**Request**:
```json
{
  "featureType": "chat"  // "chat" | "document" | "roadmap"
}
```

**Response (200 or 402)**:
```json
{
  "allowed": true,
  "remaining": 3,
  "limit": 5,
  "tier": "free"
}
```

**Response (402 - Payment Required)**:
```json
{
  "allowed": false,
  "reason": "Daily limit of 5 reached. Upgrade to Premium for unlimited access.",
  "remaining": 0,
  "limit": 5,
  "tier": "free"
}
```

---

### POST /api/credits/use

Deduct or refund a credit.

**Request**:
```json
{
  "featureType": "chat",
  "action": "deduct"  // "deduct" | "refund"
}
```

**Response (200)**:
```json
{
  "success": true,
  "remaining": 2
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid request",
  "details": "Missing required field: email"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "No valid session found"
}
```

### 402 Payment Required (Credit limit)
```json
{
  "error": "Limit reached",
  "reason": "Daily limit of 5 reached",
  "next_reset": "2026-04-10T00:00:00Z"
}
```

### 403 Forbidden (Tier restriction)
```json
{
  "error": "Feature not available",
  "required_tier": "premium",
  "current_tier": "free"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found",
  "resource": "class"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "request_id": "req_123abc"
}
```

---

## Rate Limiting

- API requests: **100 per minute per user**
- Auth endpoints: **10 per minute per IP**
- File uploads: **5 per minute per user**

---

## Authentication

All routes except `/auth/signup`, `/auth/login`, and webhooks require:

**Header**:
```
Authorization: Bearer <jwt_token>
```

**Session validation**:
- Validate token signature
- Check expiration (24 hours)
- Verify user_id exists in `profiles` table
