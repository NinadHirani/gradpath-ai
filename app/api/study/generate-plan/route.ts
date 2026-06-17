import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { generateStudyPlan } from "@/lib/study-path-engine";
import { checkCredit, deductCredit } from "@/lib/credits-system";

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const body = await req.json();
  const { examName, examDate, targetGrade, dailyStudyHours, confidence, documentIds } = body;

  // Credit check
  const creditStatus = await checkCredit(userId, 'study_plans_generated');
  if (!creditStatus.canUse) {
    return NextResponse.json({ error: creditStatus.reason }, { status: 403 });
  }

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

        await deductCredit(userId, 'study_plans_generated');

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
