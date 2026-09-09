import { NextRequest, NextResponse } from "next/server";
import { listUserRoadmaps, deleteRoadmap } from "@/lib/copilot-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;

  try {
    const roadmaps = await listUserRoadmaps(auth.userId);
    return NextResponse.json({ success: true, roadmaps });
  } catch (error: any) {
    console.error("[Copilot/Roadmaps] GET Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to list roadmaps" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;

  try {
    const { subject } = await req.json();
    if (!subject) {
      return NextResponse.json(
        { success: false, error: "Subject parameter is required" },
        { status: 400 }
      );
    }

    await deleteRoadmap(auth.userId, subject);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Copilot/Roadmaps] DELETE Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete roadmap" },
      { status: 500 }
    );
  }
}
