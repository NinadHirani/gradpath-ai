import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { generateStudyPlan } from "@/lib/study-path-engine";
import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const { examName, examDate, targetGrade, dailyStudyHours, confidence, documentIds } = body;
  if (typeof examName !== "string" || !examName.trim() || typeof examDate !== "string" || !Number.isFinite(Date.parse(examDate)) || typeof targetGrade !== "string" || typeof dailyStudyHours !== "number" || !Number.isFinite(dailyStudyHours) || dailyStudyHours <= 0 || dailyStudyHours > 24 || (confidence !== undefined && typeof confidence !== "string") || (documentIds !== undefined && (!Array.isArray(documentIds) || documentIds.some((id: unknown) => typeof id !== 'string')))) {
    return NextResponse.json({ error: "Invalid study plan inputs" }, { status: 400 });
  }
  if (!supabaseAdmin) return NextResponse.json({ error: "Study plan service unavailable" }, { status: 503 });
  if (documentIds?.length) {
    const ids = [...new Set<string>(documentIds)];
    const { data, error } = await supabaseAdmin.from('documents').select('id').eq('user_id', userId).in('id', ids);
    if (error) return NextResponse.json({ error: "Could not verify documents" }, { status: 503 });
    if (data?.length !== ids.length) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  const blocked = await reserveFeatureAttempt(userId, 'study_plans_generated');
  if (blocked) return blocked;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      try {
        send({ step: "extracting_topics", progress: 20 });
        // Simulating progress for now as generateStudyPlan is atomic
        
        const planId = await generateStudyPlan({
          userId,
          examName,
          examDate,
          targetGrade,
          dailyStudyHours,
          confidence,
          documentIds
        });

        send({ step: "complete", progress: 100, planId });
        controller.close();
      } catch (error: any) {
        console.error("[GeneratePlan] Stream Error:", error);
        send({ error: error.message || "Failed to generate plan" });
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
