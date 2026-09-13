import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ planId: string }> }): Promise<Metadata> {
  const { planId } = await params;
  if (!supabaseAdmin) return {};
  
  const { data: plan } = await supabaseAdmin
    .from('study_plans')
    .select('exam_name')
    .eq('id', planId)
    .single();

  if (!plan) return {};

  return {
    title: `My ${plan.exam_name} Study Path`,
    openGraph: {
      images: [`/api/og/study-path?planId=${planId}`],
    },
  };
}

export default async function SharePlanPage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;

  if (!supabaseAdmin) notFound();

  const { data: plan, error } = await supabaseAdmin
    .from('study_plans')
    .select(`
      *,
      topics:study_plan_topics(*)
    `)
    .eq('id', planId)
    .single();

  if (error || !plan) notFound();

  const completedTopics = plan.topics?.filter((t: any) => t.status === 'completed').length || 0;

  return (
    <div className="w-full flex-1 min-h-full flex flex-col container-premium section-spacing">
      <div className="mx-auto max-w-2xl w-full text-center space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="space-y-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[rgba(16,163,249,0.1)] text-3xl">
             🔥
          </div>
          <h1 className="text-4xl font-bold">My Study Progress</h1>
          <p className="text-[var(--text-secondary)] text-lg">
            I&apos;m preparing for <span className="text-[var(--text-primary)] font-bold">{plan.exam_name}</span> using GradePath AI.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-6 border border-[var(--border-subtle)] shadow-sm">
            <p className="text-5xl font-bold text-[var(--accent-blue)] mb-2">{plan.readiness_score}%</p>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-tertiary)]">Readiness Score</p>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-6 border border-[var(--border-subtle)] shadow-sm">
            <p className="text-5xl font-bold text-[var(--accent-green)] mb-2">{completedTopics}/{plan.topics?.length || 0}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-tertiary)]">Topics Covered</p>
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 shadow-2xl">
           <img 
             src={`/api/og/study-path?planId=${planId}`} 
             alt="Dynamic Open Graph Study Path Preview Card for exam preparation"
             className="w-full rounded-2xl shadow-sm"
           />
        </div>

        <div className="pt-8 space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--text-secondary)]">Want an AI-powered plan for your exams?</p>
            <a 
              href="/auth/signup"
              className="btn-premium px-12 py-4 text-lg inline-flex items-center gap-2"
            >
              Build My Study Path
            </a>
          </div>
          <p className="text-[10px] uppercase font-bold tracking-widest text-[var(--text-tertiary)]">
            Powered by Five Brains AI
          </p>
        </div>
      </div>
    </div>
  );
}
