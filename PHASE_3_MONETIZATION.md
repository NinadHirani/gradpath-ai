# Phase 3: Monetization Gate - Implementation Guide

## 🎯 Objective
Add Supabase Auth + Teacher Dashboard to unlock revenue. Teachers can upload curriculum + past papers, get instant analysis, and monitor student batch progress.

## 📋 High-Level Architecture

```
┌─────────────────┐
│ Supabase Auth   │←─── Email/Password login
└────────┬────────┘
         │
         ↓
┌─────────────────────┐
│ profiles table      │
│ - user_id (UUID)    │
│ - email             │
│ - role (student|    │ ←─── Role-based access
│   teacher|admin)    │
│ - subscription_tier │ ←─── Billing gate
│   (free|pro)        │
└────────┬────────────┘
         │
    ┌────┴─────────────────────┐
    ↓                          ↓
┌─────────────────────┐   ┌──────────────────┐
│ Student Dashboard   │   │ Teacher Dashboard│
│ (existing)          │   │ (NEW)            │
└─────────────────────┘   └──────────────────┘
                               │
                    ┌──────────┴──────────┐
                    ↓                     ↓
           ┌─────────────────┐  ┌────────────────────┐
           │ Syllabus Upload │  │ Student Batch      │
           │ Past Papers     │  │ Analytics          │
           └────────┬────────┘  └────────────────────┘
                    │
                    ↓
           ┌──────────────────┐
           │ PYQ Analysis     │ ←─── (already built)
           │ + Visualization  │
           └──────────────────┘
```

## 🔑 Implementation Phases

### Phase 3.1: Supabase Auth Setup

#### 1A. Enable Email Auth in Supabase
```sql
-- Already configured if Supabase is initialized
-- Check: Supabase Dashboard → Authentication → Providers
-- Email provider should be enabled
```

#### 1B. Create Auth Pages

**`app/auth/login/page.tsx`**:
```typescript
"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student"); // student or teacher
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async () => {
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      alert(`Sign up failed: ${authError.message}`);
      setLoading(false);
      return;
    }

    // Create profile with role
    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        user_id: authData.user?.id,
        email,
        role,
        subscription_tier: "free",
      });

    if (profileError) {
      alert(`Profile creation failed: ${profileError.message}`);
      setLoading(false);
      return;
    }

    router.push(role === "teacher" ? "/teacher" : "/dashboard");
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
        <h1 className="text-2xl font-bold mb-6">Join GTU Learn</h1>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg mb-4"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg mb-4"
        />

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg mb-6"
        >
          <option value="student">I'm a Student</option>
          <option value="teacher">I'm a Teacher</option>
        </select>

        <button
          onClick={handleSignUp}
          disabled={loading}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>
      </div>
    </div>
  );
}
```

#### 1C. Create Middleware for Role-Based Access

**`lib/auth-middleware.ts`**:
```typescript
import { supabase } from './supabase';

export async function checkUserRole(userId: string, requiredRole: 'student' | 'teacher' | 'admin') {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (!profile || profile.role !== requiredRole) {
    throw new Error('Unauthorized: Insufficient permissions');
  }

  return true;
}

export async function checkSubscription(userId: string, requiredTier: 'free' | 'pro') {
  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_tier')
    .eq('user_id', userId)
    .single();

  if (!profile) throw new Error('Profile not found');

  const tiers = { free: 0, pro: 1 };
  if (tiers[profile.subscription_tier] < tiers[requiredTier]) {
    throw new Error('Upgrade to Pro to access this feature');
  }

  return true;
}
```

---

### Phase 3.2: Teacher Dashboard

#### 2A. Create Teacher Layout

**`app/teacher/layout.tsx`**:
```typescript
export default function TeacherLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between">
          <h1 className="text-xl font-bold">GTU Learn - Teacher</h1>
          <a href="/auth/logout" className="text-blue-600">Logout</a>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
}
```

#### 2B. Teacher Dashboard Home

**`app/teacher/page.tsx`**:
```typescript
"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface TeacherDashboardData {
  classCount: number;
  totalStudents: number;
  averageWeakness: string;
  lastResearchDate: string;
}

export default function TeacherDashboard() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const user = await supabase.auth.getUser();

      // Get classes created by this teacher
      const { data: classes } = await supabase
        .from('teacher_classes')
        .select('*')
        .eq('teacher_id', user.data.user?.id);

      // Get students in these classes
      const studentCount = classes?.reduce((acc, c) => acc + (c.student_count || 0), 0) || 0;

      // Get collective weakness pattern
      const { data: weaknesses } = await supabase
        .rpc('get_class_weakness_stats', {
          teacher_id: user.data.user?.id,
        });

      setData({
        classCount: classes?.length || 0,
        totalStudents: studentCount,
        averageWeakness: weaknesses?.[0]?.subject || 'N/A',
        lastResearchDate: new Date().toISOString(),
      });
    };

    fetchData();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Teacher Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-slate-600 text-sm font-medium">Classes</p>
          <p className="text-3xl font-bold">{data?.classCount || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-slate-600 text-sm font-medium">Total Students</p>
          <p className="text-3xl font-bold">{data?.totalStudents || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-slate-600 text-sm font-medium">Most Common Weakness</p>
          <p className="text-3xl font-bold">{data?.averageWeakness}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-4">
        <a href="/teacher/upload" className="block bg-blue-600 text-white px-6 py-3 rounded-lg font-medium">
          📤 Upload Curriculum & Past Papers
        </a>
        <a href="/teacher/classes" className="block bg-green-600 text-white px-6 py-3 rounded-lg font-medium">
          👥 Manage Classes
        </a>
        <a href="/teacher/analytics" className="block bg-purple-600 text-white px-6 py-3 rounded-lg font-medium">
          📊 View Batch Analytics
        </a>
      </div>
    </div>
  );
}
```

#### 2C. Upload Page

**`app/teacher/upload/page.tsx`**:
```typescript
"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function TeacherUploadPage() {
  const [documents, setDocuments] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (documents.length === 0) return;
    setUploading(true);

    for (const file of documents) {
      const user = await supabase.auth.getUser();

      // Upload to Supabase Storage
      const { error } = await supabase.storage
        .from('curriculum')
        .upload(
          `${user.data.user?.id}/${file.name}`,
          file
        );

      if (error) {
        alert(`Upload failed: ${error.message}`);
        setUploading(false);
        return;
      }

      // Trigger PYQ analysis via API
      const response = await fetch('/api/teacher/analyze-curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
        }),
      });

      if (!response.ok) {
        alert('Analysis failed');
        setUploading(false);
        return;
      }
    }

    alert('✅ Curriculum uploaded and analyzed!');
    setUploading(false);
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-6">Upload Curriculum</h1>

      <div className="bg-white p-8 rounded-lg shadow">
        <div
          className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center cursor-pointer"
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <p className="text-lg font-medium mb-2">📄 Drop files here or click to upload</p>
          <p className="text-sm text-slate-600">
            PDF (syllabus, past papers) - Max 50MB
          </p>
        </div>

        <input
          id="file-input"
          type="file"
          multiple
          accept=".pdf"
          onChange={(e) => setDocuments(Array.from(e.target.files || []))}
          className="hidden"
        />

        {documents.length > 0 && (
          <div className="mt-6">
            <h3 className="font-medium mb-3">Selected Files:</h3>
            <ul className="space-y-2">
              {documents.map((doc) => (
                <li key={doc.name} className="text-sm text-slate-700">
                  ✅ {doc.name}
                </li>
              ))}
            </ul>

            <button
              onClick={handleUpload}
              disabled={uploading}
              className="mt-6 w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? "Analyzing..." : "Upload & Analyze"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

### Phase 3.3: Batch Analytics

**`app/teacher/analytics/page.tsx`**:
```typescript
"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function TeacherAnalyticsPage() {
  const [batchStats, setBatchStats] = useState<any>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      const user = await supabase.auth.getUser();

      // Get PYQ patterns for all students in teacher's classes
      const { data } = await supabase
        .rpc('get_batch_pyq_patterns', {
          teacher_id: user.data.user?.id,
        });

      setBatchStats(data);
    };

    fetchAnalytics();
  }, []);

  if (!batchStats) return <p>Loading analytics...</p>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Batch Analytics</h1>

      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-bold mb-4">High-ROI Topics (Class-Wide)</h2>
        <div className="space-y-3">
          {batchStats.topics?.slice(0, 5).map((topic: any) => (
            <div key={topic.topic} className="flex justify-between items-center">
              <span>{topic.topic}</span>
              <span className="text-sm text-slate-600">
                Appears in {topic.exam_frequency}% of exams | {topic.struggling_students} students struggling
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Individual Student Progress</h2>
        <table className="w-full text-sm">
          <thead className="border-b">
            <tr>
              <th className="text-left py-2">Student</th>
              <th className="text-left py-2">Cards Done</th>
              <th className="text-left py-2">Weakest Topic</th>
              <th className="text-left py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {batchStats.students?.map((student: any) => (
              <tr key={student.id} className="border-b">
                <td className="py-3">{student.name}</td>
                <td className="py-3">{student.srs_completed}</td>
                <td className="py-3">{student.weakness}</td>
                <td className="py-3">
                  <a href={`/teacher/student/${student.id}`} className="text-blue-600 hover:underline">
                    View Profile
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

---

## 📊 Database Schema for Phase 3

### New Tables

```sql
-- Teacher Dashboard
CREATE TABLE teacher_classes (
  id UUID PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES profiles(user_id),
  class_name VARCHAR(255) NOT NULL,
  subject VARCHAR(100),
  student_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
);

-- Student-Class Mapping
CREATE TABLE class_enrollments (
  id UUID PRIMARY KEY,
  class_id UUID NOT NULL REFERENCES teacher_classes(id),
  student_id UUID NOT NULL REFERENCES profiles(user_id),
  enrolled_at TIMESTAMP DEFAULT NOW(),
);

-- Uploaded Curriculum
CREATE TABLE teacher_curriculum (
  id UUID PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES profiles(user_id),
  file_name VARCHAR(255),
  file_url VARCHAR(1024),
  analysis_json JSONB, -- Contains PYQ patterns
  uploaded_at TIMESTAMP DEFAULT NOW(),
);

-- RLS Policies
ALTER TABLE teacher_classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers can view their classes"
  ON teacher_classes FOR SELECT
  USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can insert their classes"
  ON teacher_classes FOR INSERT
  WITH CHECK (auth.uid() = teacher_id);
```

---

## ✅ Launch Checklist

### Authentication
- [ ] Supabase Auth enabled (Email provider)
- [ ] `app/auth/login` page created
- [ ] Sign-up creates `profiles` row with role
- [ ] Logout functionality works

### Teacher Dashboard
- [ ] Teacher home page displays class stats
- [ ] Analytics page shows batch PYQ patterns
- [ ] Upload page accepts PDFs

### Student Experience (No Changes)
- [ ] Students still use `/dashboard` and `/study`
- [ ] Student profile injection (Phase 2A) working

### Subscription Gates
- [ ] Free tier limited to 1 class, 30 students
- [ ] Pro tier unlimited
- [ ] Upgrade prompt on limit

### Testing
- [ ] Sign up as student → See student dashboard
- [ ] Sign up as teacher → See teacher dashboard
- [ ] Teacher uploads curriculum → Analyze runs
- [ ] Student browses analytics → Works

---

## 💰 Monetization Math

**Target**: GTU Engineering Branch (100 students × 5 years = ~500 potential users)

**Pricing**:
- **Free**: 1 batch, 30 students max, basic dashboard
- **Pro**: Unlimited batches, unlimited students, advanced analytics
  - ₹500/student/year = ₹50,000 for 100-student batch
  - 5 engineering colleges × 500 students = ₹1.25L/year

---

## 🚀 Next After Phase 3

- SSO (Google/GitHub login for faster onboarding)
- AI-powered learning path recommendations
- Real-time collaboration features
- Mobile app

---

**Estimated Effort**: 5-7 days | **Priority**: Medium | **Revenue Unlock**: YES
