# Action Plan: Schema Unification, Dynamic Onboarding, Syllabus Parsing, and UI Polish

This plan addresses the remaining items in the project's markdown documents, incorporating the decisions reached during the grill interview.

## Proposed Changes

### 1. Database Schema Alignment
Reconcile table discrepancies by standardizing on `user_profiles` instead of `profiles` in the migration file to maintain compatibility with the active codebase.

#### [MODIFY] [001_phase3_schema.sql](file:///Users/ninadhirani/Desktop/ai-project/supabase/migrations/001_phase3_schema.sql)
- Rename references to `profiles` table to `user_profiles`.
- Keep existing column definitions (such as `user_id` as `TEXT` to match signup/onboarding routes).
- Add column `show_to_recruiters` default to `FALSE` if not already present.

---

### 2. Onboarding & Recruiter Visibility
Integrate visibility toggle directly into the onboarding steps so students can choose whether recruiters can find them.

#### [MODIFY] [page.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/onboarding/page.tsx)
- Add a visual switch or checkbox for **"Allow recruiters to view my profile"** in Step 3 (Goals) or Step 4 (Materials).
- Save this preference under the `show_to_recruiters` key in the database upsert call.

---

### 3. Dynamic PDF Syllabus Parser & Web Curriculum Search
Implement parser extraction and structured LLM queries to parse syllabi for any university. Additionally, allow real-time query expansion to fetch curriculum data from Google.

#### [MODIFY] [route.ts](file:///Users/ninadhirani/Desktop/ai-project/app/api/pyq/upload/route.ts)
- Switch target extraction pattern to send text to a structured LLM parser to output a standardized JSON schema of units, topics, and difficulty.

#### [MODIFY] [central-intelligence.ts](file:///Users/ninadhirani/Desktop/ai-project/lib/central-intelligence.ts)
- Integrate web search capability (using Tavily or Exa) to retrieve curriculum data from Google when a student mentions their college or university name.

---

### 4. Reusable UI Components
Build centralized UI components for consistent loading, empty states, and errors.

#### [NEW] [Skeleton.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/ui/Skeleton.tsx)
- Add basic skeletal loading state styled with Tailwind.

#### [NEW] [ErrorCard.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/ui/ErrorCard.tsx)
- Reusable card with error message and optional retry handler.

#### [NEW] [EmptyState.tsx](file:///Users/ninadhirani/Desktop/ai-project/app/components/ui/EmptyState.tsx)
- Centralized fallback visual for empty dashboards or search results.

---

## Verification Plan

### Automated Tests
Run Vitest checks to ensure code integrity:
```bash
# Verify tests run clean
npm run test
```

### Manual Verification
1. Run the onboarding flow as a new user, verify selecting the recruiter toggle saves correctly in `user_profiles`.
2. Upload a custom syllabus PDF and inspect the parsed JSON database entries.
3. Test university curriculum query in chat to verify Google search results integration.
