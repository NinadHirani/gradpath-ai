import { NextRequest, NextResponse } from "next/server";
import { getDueReviews } from "@/lib/srs-engine";
import { resolveRequestUserId } from "@/lib/request-auth";

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveRequestUserId(request, { allowAnonymous: true });
    if (!auth.ok) return auth.response;

    const reviews = await getDueReviews(auth.userId);

    return NextResponse.json({
      dueReviews: reviews.map((item) => ({
        id: item.id,
        topic: item.topic_name,
        question: item.topic_name,
        dueAt: item.next_review_date,
      })),
      totalDue: reviews.length,
    });
  } catch (error) {
    console.error("[SRS API] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch due reviews" },
      { status: 500 }
    );
  }
}
