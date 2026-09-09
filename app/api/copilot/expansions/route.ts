import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabase } from "@/lib/supabase";
import { getUserProfile } from "@/lib/user-profile-json";
import type { TopicExpansion } from "@/lib/copilot-types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const url = new URL(req.url);
  const subject = url.searchParams.get("subject");

  if (!subject) {
    return NextResponse.json(
      { error: "Missing required query parameter: subject" },
      { status: 400 }
    );
  }

  const expansionsMap: Record<string, TopicExpansion> = {};

  try {
    // 1. Fetch from Supabase topic_expansions
    const { data, error } = await supabase
      .from("topic_expansions")
      .select("topic_id, expansion_data")
      .eq("user_id", userId)
      .eq("subject", subject);

    if (!error && data) {
      data.forEach((row: any) => {
        expansionsMap[row.topic_id] = row.expansion_data as TopicExpansion;
      });
      return NextResponse.json({ success: true, expansions: expansionsMap });
    }
  } catch (err) {
    // Fall back to local JSON preferences cache
  }

  // 2. Fetch from local JSON user preferences fallback
  try {
    const profile = getUserProfile(userId);
    const cache = (profile.preferences?.expansionCache || {}) as Record<string, TopicExpansion>;
    
    Object.entries(cache).forEach(([topicId, exp]) => {
      expansionsMap[topicId] = exp;
    });

    return NextResponse.json({ success: true, expansions: expansionsMap });
  } catch {
    return NextResponse.json({ success: true, expansions: {} });
  }
}
