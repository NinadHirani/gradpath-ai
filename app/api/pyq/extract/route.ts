import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { createRateLimiter } from "@/lib/rate-limiter";
import { NextRequest, NextResponse } from "next/server";
import { extractQuestionsFromPapers } from "@/lib/pyq/extraction-service";
import { getExistingPyqRuntimeStore } from "@/lib/pyq/runtime-store";
import { resolveRequestUserId } from "@/lib/request-auth";

const limiter = createRateLimiter({ maxRequests: 5, windowMs: 5 * 60 * 1000 });

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymous: false, allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const jobId = typeof body?.jobId === "string" ? body.jobId : "";

    if (!jobId) {
      return NextResponse.json({ error: "jobId is required" }, { status: 400 });
    }

    const store = getExistingPyqRuntimeStore(auth.userId);
    if (!store) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
    const job = store.getJob(jobId);

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.extractedQuestions.length) return NextResponse.json({ success: true, jobId, extractedCount: job.extractedQuestions.length, extractedQuestions: job.extractedQuestions, progress: store.toProgress(jobId) });
    const rate = limiter.check(auth.userId);
    if (!rate.allowed) return NextResponse.json({ error: "Too many extraction attempts" }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSecs) } });
    if (job.status === "running") return NextResponse.json({ error: "Job already running" }, { status: 409 });
    const papers = store.getPapersByIds(job.paperIds);
    if (papers.length !== job.paperIds.length) return NextResponse.json({ error: "Papers expired; upload again" }, { status: 404 });
    const blocked = await reserveFeatureAttempt(auth.userId, "topic_notes_generated");
    if (blocked) return blocked;
    if (store.getJob(jobId)?.status === "running") return NextResponse.json({ error: "Job already running" }, { status: 409 });
    const current = store.getJob(jobId);
    if (!current) return NextResponse.json({ error: "Job expired" }, { status: 404 });
    if (current.extractedQuestions.length) return NextResponse.json({ success: true, jobId, extractedCount: current.extractedQuestions.length, extractedQuestions: current.extractedQuestions, progress: store.toProgress(jobId) });
    store.updateJobProgress(jobId, "extracting_questions", "running", 25, "Extracting text and questions");
    let extractedQuestions;
    try {
      extractedQuestions = await extractQuestionsFromPapers(papers);
    } catch (error) {
      if (store.getJob(jobId)) store.updateJobProgress(jobId, "extracting_questions", "failed", 25, "Extraction failed; retry or use smaller papers");
      throw error;
    }

    store.setExtractedQuestions(jobId, extractedQuestions);
    store.updateJobProgress(
      jobId,
      "extracting_questions",
      "completed",
      45,
      `Extracted ${extractedQuestions.length} questions`
    );

    return NextResponse.json({
      success: true,
      jobId,
      extractedCount: extractedQuestions.length,
      extractedQuestions,
      progress: store.toProgress(jobId),
    });
  } catch (error) {
    console.error("[PYQ Extract API] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Extraction failed" },
      { status: 500 }
    );
  }
}
