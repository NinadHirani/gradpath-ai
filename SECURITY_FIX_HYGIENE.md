# Security Fix — Hygiene Issues

## Fix 7: Basic rate limiting on `/api/copilot/search`

### Problem
`/api/copilot/search` is the most expensive route in the codebase — it runs web
searches (Google CSE → Tavily → SerpAPI) + a full Groq LLM pipeline + saves to
Supabase. A logged-in user can call it in a tight loop with no throttling, burning
all your API credits in minutes.

No Redis/Upstash is in the stack yet, so this uses a simple in-memory Map per
process — good enough for a single Vercel serverless instance. Note: this resets on
cold start, but it's far better than nothing.

### Fix — `app/api/copilot/search/route.ts`

Add this rate-limit block at the top of the file, after imports:

```ts
// Simple in-memory rate limiter — max 5 roadmap generations per user per 10 minutes
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSecs: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSecs: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterSecs: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSecs: 0 };
}
```

Then inside the `POST` handler, right after the `resolveRequestUserId` block:

```ts
const rateCheck = checkRateLimit(auth.userId);
if (!rateCheck.allowed) {
  return NextResponse.json(
    {
      error: `Too many roadmap requests. Please wait ${rateCheck.retryAfterSecs} seconds before trying again.`,
      retryAfter: rateCheck.retryAfterSecs,
    },
    {
      status: 429,
      headers: { 'Retry-After': String(rateCheck.retryAfterSecs) },
    }
  );
}
```

When you add Upstash Redis later (recommended for production), replace `rateLimitMap`
with `@upstash/ratelimit` — the interface is a one-line swap.

---

## Fix 8: Add magic-bytes check to file upload validation

### Problem
`validateFile` in `lib/document-processor.ts` checks `file.type` and extension, but
`file.type` is the browser-supplied MIME type — it is trivially spoofed. A malicious
actor can rename a `.exe` to `.pdf`, set `Content-Type: application/pdf`, and it passes
the current check. The actual file bytes are never inspected.

### Fix — `lib/document-processor.ts`

Add a magic-bytes checker. Insert this function above `validateFile`:

```ts
const MAGIC_BYTES: Record<string, number[]> = {
  'application/pdf':  [0x25, 0x50, 0x44, 0x46], // %PDF
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [0x50, 0x4B, 0x03, 0x04], // PK (zip/docx)
  // txt, md, csv are plaintext — no reliable magic bytes, skip check for these
};

async function checkMagicBytes(file: File): Promise<boolean> {
  const claimedType = file.type?.toLowerCase();
  const expectedBytes = MAGIC_BYTES[claimedType];
  if (!expectedBytes) return true; // no magic bytes defined for this type — allow through

  const slice = await file.slice(0, expectedBytes.length).arrayBuffer();
  const actual = new Uint8Array(slice);
  return expectedBytes.every((byte, i) => actual[i] === byte);
}
```

Then update `validateFile` to call it (it becomes async):

```ts
export async function validateFile(file: File): Promise<{ valid: boolean; error?: string }> {
  if (!file) return { valid: false, error: 'No file provided' };

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large. Maximum size is 10MB. File is ${(file.size / 1024 / 1024).toFixed(2)}MB`,
    };
  }

  if (!isSupportedFileType(file.type, file.name)) {
    return {
      valid: false,
      error: `Unsupported file type: ${file.type || getFileExtension(file.name)}. Supported: PDF, DOCX, TXT, MD, CSV`,
    };
  }

  const magicValid = await checkMagicBytes(file);
  if (!magicValid) {
    return {
      valid: false,
      error: 'File content does not match its declared type. Please upload a genuine PDF or DOCX file.',
    };
  }

  return { valid: true };
}
```

**Important:** since `validateFile` is now async, update its call site in
`app/api/documents/upload/route.ts`:

```diff
- const validation = validateFile(file);
+ const validation = await validateFile(file);
```

No other call sites exist (confirmed by grep).
