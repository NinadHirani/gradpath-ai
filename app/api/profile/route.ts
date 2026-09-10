import { NextRequest, NextResponse } from "next/server";
import { getUserProfile, updateUserProfile } from "@/lib/user-profile-json";
import type { UserProfileData } from "@/lib/user-profile-json";
import { resolveRequestUserId } from "@/lib/request-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveRequestUserId(request);
    if (!auth.ok) return auth.response;
    const userId = auth.userId;

    const profile = getUserProfile(userId);

    return NextResponse.json(profile, {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("[Profile API] Error:", error);
    return NextResponse.json(
      { error: "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveRequestUserId(request);
    if (!auth.ok) return auth.response;
    const userId = auth.userId;

    const body = await request.json();
    const { profile } = body;

    if (!profile) {
      return NextResponse.json(
        { error: "Profile data required" },
        { status: 400 }
      );
    }

    const updated = updateUserProfile(userId, profile as Partial<UserProfileData>);

    return NextResponse.json(updated, {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("[Profile API] POST Error:", error);
    return NextResponse.json(
      { error: "Failed to save profile" },
      { status: 500 }
    );
  }
}

