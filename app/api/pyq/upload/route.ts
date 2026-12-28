import { NextRequest, NextResponse } from "next/server";
import { validateFile } from "@/lib/document-processor";
import { getPyqRuntimeStore, PyqCapacityError } from "@/lib/pyq/runtime-store";
import { resolveRequestUserId } from "@/lib/request-auth";
import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { PYQ_MAX_FILES, PYQ_MAX_UPLOAD_BYTES } from "@/lib/pyq/runtime-policy";
import { createRateLimiter } from "@/lib/rate-limiter";

const limiter = createRateLimiter({ maxRequests: 5, windowMs: 5 * 60 * 1000 });

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const rate = limiter.check(auth.userId);
  if (!rate.allowed) return NextResponse.json({ error: "Too many uploads" }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSecs) } });
  const declaredSize = Number(request.headers.get("content-length"));
  if (declaredSize > PYQ_MAX_UPLOAD_BYTES + 65536) return NextResponse.json({ error: "Past-paper upload is too large" }, { status: 413 });
  try {
    const formData = await request.formData();
    const rawSubject = formData.get("subject");
    const subject = typeof rawSubject === "string" ? rawSubject.trim() : "General";
    if (!subject || subject.length > 150 || /[\r\n\u0000]/.test(subject)) return NextResponse.json({ error: "Invalid subject" }, { status: 400 });

    const parts = formData.getAll("files");
    if (!parts.length) {
      const single = formData.get("file");
      if (single) parts.push(single);
    }
    if (parts.some(part => !(part instanceof File))) return NextResponse.json({ error: "Invalid file upload" }, { status: 400 });
    const files = parts as File[];

    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    if (files.length > PYQ_MAX_FILES || files.reduce((total, file) => total + file.size, 0) > PYQ_MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Upload up to 5 papers and 4 MiB total in this test workflow." }, { status: 413 });
    }
    const acceptedFiles: File[] = [];
    const rejectedFiles: Array<{ fileName: string; reason: string }> = [];

    for (const file of files) {
      const validation = await validateFile(file);
      if (!validation.valid) {
        rejectedFiles.push({
          fileName: file.name,
          reason: validation.error || "Validation failed",
        });
        continue;
      }
      acceptedFiles.push(file);
    }

    if (!acceptedFiles.length) {
      return NextResponse.json(
        { error: "All files were rejected", rejectedFiles },
        { status: 400 }
      );
    }

    const bytes = acceptedFiles.reduce((total, file) => total + file.size, 0);
    const blocked = await reserveFeatureAttempt(auth.userId, "documents_uploaded");
    if (blocked) return blocked;
    const inputs = await Promise.all(acceptedFiles.map(async file => ({
      subject,
      fileName: file.name.slice(0, 240),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      base64: Buffer.from(await file.arrayBuffer()).toString("base64"),
    })));
    // Allocate owner storage only after async validation/reads; registration is synchronous.
    const runtimeStore = getPyqRuntimeStore(auth.userId);
    if (!runtimeStore.canCreateJob(bytes)) throw new PyqCapacityError("Past-paper workspace is full. Delete an earlier job or wait for expiry.");
    const papers = inputs.map(input => runtimeStore.createPaper(input));
    const job = runtimeStore.createJobWithPapers(subject, papers);
    runtimeStore.updateJobProgress(job.id, "parsing_papers", "queued", 10, "Papers uploaded and queued");

    return NextResponse.json({
      success: true,
      jobId: job.id,
      subject,
      papers: papers.map((paper) => ({
        id: paper.id,
        fileName: paper.fileName,
        mimeType: paper.mimeType,
        size: paper.size,
        yearHint: paper.yearHint,
        seasonHint: paper.seasonHint,
      })),
      rejectedFiles,
      progress: runtimeStore.toProgress(job.id),
    });
  } catch (error) {
    if (error instanceof PyqCapacityError) return NextResponse.json({ error: error.message }, { status: 429 });
    console.error("[PYQ Upload API] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    );
  }
}
