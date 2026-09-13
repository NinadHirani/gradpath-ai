import { NextRequest, NextResponse } from "next/server";
import { saveCareerProfile, getCareerProfile, CAREER_MAP } from "@/lib/career-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  const profile = await getCareerProfile(auth.userId);
  return NextResponse.json({ success: true, profile });
}

export async function POST(request: NextRequest) {
  const auth = await resolveRequestUserId(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const targetRole = typeof body?.targetRole === "string" ? body.targetRole.trim() : "";
    const requiredSkills = Array.isArray(body?.requiredSkills)
      ? body.requiredSkills.filter((v: unknown): v is string => typeof v === "string")
      : (CAREER_MAP[targetRole] || []);
    const gapSkills = Array.isArray(body?.gapSkills)
      ? body.gapSkills.filter((v: unknown): v is string => typeof v === "string")
      : [];
    const alignedSubjects = Array.isArray(body?.alignedSubjects)
      ? body.alignedSubjects.filter((v: unknown): v is string => typeof v === "string")
      : [];
    const knownSkills = Array.isArray(body?.knownSkills)
      ? body.knownSkills.filter((v: unknown): v is string => typeof v === "string")
      : [];
    const simulatedSkills = Array.isArray(body?.simulatedSkills)
      ? body.simulatedSkills.filter((v: unknown): v is string => typeof v === "string")
      : [];
    const readinessScore = typeof body?.readinessScore === "number" ? body.readinessScore : undefined;

    if (!targetRole) {
      return NextResponse.json({ success: false, error: "targetRole is required" }, { status: 400 });
    }

    await saveCareerProfile(auth.userId, {
      targetRole,
      requiredSkills,
      gapSkills,
      alignedSubjects,
      knownSkills,
      simulatedSkills,
      readinessScore
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to save profile" },
      { status: 500 }
    );
  }
}
