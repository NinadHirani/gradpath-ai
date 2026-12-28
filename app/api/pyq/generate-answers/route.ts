import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { PYQ_MAX_ANSWERS_PER_REQUEST } from "@/lib/pyq/runtime-policy";
import { NextRequest, NextResponse } from "next/server";
import { generateAnswersForClusters } from "@/lib/pyq/answer-service";
import { getExistingPyqRuntimeStore } from "@/lib/pyq/runtime-store";
import { resolveRequestUserId } from "@/lib/request-auth";
import { createRateLimiter } from "@/lib/rate-limiter";

const limiter = createRateLimiter({ maxRequests: 5, windowMs: 5 * 60 * 1000 });

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymous: false, allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  const rl = limiter.check(auth.userId);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSecs) } }
    );
  }

  try {
    const body = await request.json();
    const jobId = typeof body?.jobId === "string" ? body.jobId : "";
    const mode = body?.mode === "top_repeated" ? "top_repeated" : "all";
    const limit = Math.min(Math.max(Math.floor(Number(body?.limit) || PYQ_MAX_ANSWERS_PER_REQUEST), 1), PYQ_MAX_ANSWERS_PER_REQUEST);

    if (!jobId) {
      return NextResponse.json({ error: "jobId is required" }, { status: 400 });
    }

    const store = getExistingPyqRuntimeStore(auth.userId);
    if (!store) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
    const job = store.getJob(jobId);
    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.status === "running") return NextResponse.json({ error: "Job already running" }, { status: 409 });
    if (!job.clusters.length) {
      return NextResponse.json(
        { error: "No clusters found. Run /api/pyq/cluster first." },
        { status: 400 }
      );
    }

    if (body?.clusterIds !== undefined && (!Array.isArray(body.clusterIds) || body.clusterIds.length > PYQ_MAX_ANSWERS_PER_REQUEST || body.clusterIds.some((id: unknown) => typeof id !== "string") || new Set(body.clusterIds).size !== body.clusterIds.length)) return NextResponse.json({ error: "Invalid question selection" }, { status: 400 });
    const selectedClusters = Array.isArray(body.clusterIds) && body.clusterIds.length > 0
      ? job.clusters.filter((c) => body.clusterIds.includes(c.id))
      : mode === "top_repeated"
        ? [...job.clusters].sort((a, b) => b.frequency - a.frequency).slice(0, limit)
        : job.clusters;

    if (!selectedClusters.length || selectedClusters.length > PYQ_MAX_ANSWERS_PER_REQUEST || (Array.isArray(body.clusterIds) && body.clusterIds.length !== selectedClusters.length)) return NextResponse.json({ error: "Select 1 to 5 questions per answer batch." }, { status: 400 });
    const blocked = await reserveFeatureAttempt(auth.userId, "topic_notes_generated");
    if (blocked) return blocked;
    if (store.getJob(jobId)?.status === "running") return NextResponse.json({ error: "Job already running" }, { status: 409 });
    const current = store.getJob(jobId);
    if (!current) return NextResponse.json({ error: "Job expired" }, { status: 404 });
    if (selectedClusters.some(cluster => !current.clusters.some(c => c.id === cluster.id))) return NextResponse.json({ error: "Question groups changed; refresh your selection" }, { status: 409 });
    store.updateJobProgress(jobId, "generating_answers", "running", 90, "Generating exam-optimized answers");

    let generatedAnswers;
    try {
      generatedAnswers = await generateAnswersForClusters(selectedClusters);
    } catch (error) {
      if (store.getJob(jobId)) store.updateJobProgress(jobId, "generating_answers", "failed", 90, "Generation failed");
      throw error;
    }
    const updated = store.setGeneratedAnswers(jobId, generatedAnswers);

    store.updateJobProgress(jobId, "completed", "completed", 100, "PYQ answer booklet is ready for export");

    return NextResponse.json({
      success: true,
      jobId,
      generatedCount: generatedAnswers.length,
      mode,
      generatedAnswers: updated.generatedAnswers,
      progress: store.toProgress(jobId),
    });
  } catch (error) {
    console.error("[PYQ Generate API] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Answer generation failed" },
      { status: 500 }
    );
  }
}
