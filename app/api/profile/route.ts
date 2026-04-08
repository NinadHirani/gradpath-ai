import { NextRequest, NextResponse } from "next/server";
import { getUserProfile, updateUserProfile } from "@/lib/user-profile-json";
import type { UserProfileData } from "@/lib/user-profile-json";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId") || "anonymous";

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
    const body = await request.json();
    const { userId = "anonymous", profile } = body;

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
