import { NextRequest, NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/request-auth";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const auth = await resolveRequestUserId(req);
  if (!auth.ok) return auth.response;
  const userId = auth.userId;

  const url = new URL(req.url);
  const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0];

  const { data: tasks, error } = await supabase
    .from('study_plan_tasks')
    .select(`
      *,
      topic:study_plan_topics(name, unit, document_id)
    `)
    .eq('scheduled_date', date)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tasks });
}
