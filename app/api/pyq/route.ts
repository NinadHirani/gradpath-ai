import { resolveRequestUserId } from "@/lib/request-auth";
import { NextRequest, NextResponse } from "next/server";
import { getExistingPyqRuntimeStore } from "@/lib/pyq/runtime-store";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId") || "";

    if (!jobId) {
      return NextResponse.json({ error: "jobId query parameter is required" }, { status: 400 });
    }

    const store = getExistingPyqRuntimeStore(auth.userId);
    if (!store) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
    const job = store.getJob(jobId);

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      job: {
        id: job.id,
        subject: job.subject,
        status: job.status,
        stage: job.stage,
        progressPercent: job.progressPercent,
        stageMessage: job.stageMessage,
        paperCount: job.paperIds.length,
        extractedCount: job.extractedQuestions.length,
        clusterCount: job.clusters.length,
        generatedCount: job.generatedAnswers.length,
        errors: job.errors,
        updatedAt: job.updatedAt,
      },
    });
  } catch (error) {
    console.error("[PYQ Status API] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to get job status" },
      { status: 500 }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    {
      error:
        "This endpoint no longer accepts POST actions. Use /api/pyq/upload, /api/pyq/extract, /api/pyq/cluster, /api/pyq/analysis, /api/pyq/generate-answers, /api/pyq/export.",
    },
    { status: 405 }
  );
}

export async function DELETE(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const jobId = new URL(request.url).searchParams.get("jobId") || "";
  if (!jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  const store = getExistingPyqRuntimeStore(auth.userId);
  if (!store?.deleteJob(jobId)) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
  return NextResponse.json({ success: true });
}
