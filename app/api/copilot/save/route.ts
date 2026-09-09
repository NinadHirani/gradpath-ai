import { NextRequest, NextResponse } from "next/server";
import { saveActiveRoadmap } from "@/lib/copilot-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  try {
    const body = await req.json();
    const { roadmap } = body;

    if (!roadmap || !roadmap.subject) {
      return NextResponse.json({ success: false, error: "Missing roadmap or subject" }, { status: 400 });
    }

    await saveActiveRoadmap(userId, roadmap, roadmap.subject);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Copilot/Save] Error:", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to save roadmap" }, { status: 500 });
  }
}
