import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import StudyPathHeader from "./StudyPathHeader";
import ViewTabs from "./ViewTabs";

export default async function StudyPathPage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;

  // Fetch plan data with topics and tasks using admin to ensure access for Server Component
  const { data: plan, error } = await supabaseAdmin!
    .from('study_plans')
    .select(`
      *,
      topics:study_plan_topics(*),
      tasks:study_plan_tasks(*)
    `)
    .eq('id', planId)
    .single();

  if (error || !plan) {
    console.error("[StudyPathPage] Error fetching plan:", error);
    notFound();
  }

  return (
    <main className="container-premium section-spacing">
      <div className="mx-auto max-w-5xl space-y-8">
        <StudyPathHeader plan={plan} />
        <ViewTabs plan={plan} />
      </div>
    </main>
  );
}
