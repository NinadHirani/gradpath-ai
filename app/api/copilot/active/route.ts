import { NextRequest, NextResponse } from "next/server";
import { getFullActiveRoadmap } from "@/lib/copilot-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  try {
    const subject = req.nextUrl.searchParams.get("subject") || undefined;
    const roadmap = await getFullActiveRoadmap(userId, subject);
    if (!roadmap) {
      return NextResponse.json({ success: false, error: "No active roadmap found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, roadmap });
  } catch (error: any) {
    console.error("[Copilot/Active] Error:", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to load active roadmap" }, { status: 500 });
  }
}
