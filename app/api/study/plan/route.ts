import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const { data: plan, error } = await supabase
    .from('study_plans')
    .select(`
      *,
      topics:study_plan_topics(*)
    `)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ plan });
}
