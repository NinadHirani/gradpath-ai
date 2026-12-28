import { NextRequest, NextResponse } from "next/server";
import { clusterQuestions } from "@/lib/pyq/clustering-service";
import { getExistingPyqRuntimeStore } from "@/lib/pyq/runtime-store";
import { resolveRequestUserId } from "@/lib/request-auth";

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request, { allowAnonymous: false, allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const jobId = typeof body?.jobId === "string" ? body.jobId : "";
    const threshold = typeof body?.threshold === "number" ? body.threshold : 0.68;
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) return NextResponse.json({ error: "Invalid clustering threshold" }, { status: 400 });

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
    if (!job.extractedQuestions.length) {
      return NextResponse.json(
        { error: "No extracted questions found. Run /api/pyq/extract first." },
        { status: 400 }
      );
    }

    store.updateJobProgress(jobId, "detecting_duplicates", "running", 55, "Grouping semantically similar questions");

    const clusters = clusterQuestions(job.extractedQuestions, threshold);
    store.setClusters(jobId, clusters);

    store.updateJobProgress(
      jobId,
      "detecting_duplicates",
      "completed",
      70,
      `Created ${clusters.length} consolidated PYQ groups`
    );

    return NextResponse.json({
      success: true,
      jobId,
      clusterCount: clusters.length,
      clusters,
      progress: store.toProgress(jobId),
    });
  } catch (error) {
    console.error("[PYQ Cluster API] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Clustering failed" },
      { status: 500 }
    );
  }
}
