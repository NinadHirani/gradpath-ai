"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Target, CalendarDays, BookOpen, Loader2, Zap, Check } from "lucide-react";
import FileUpload from "@/app/components/FileUpload";
import { UploadedDocument } from "@/lib/types";

const inputClass =
  "w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-blue)] focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)]";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-[6px] border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-default)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50";

export default function StudyPathSetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [examName, setExamName] = useState("");
  const [nextExamDate, setNextExamDate] = useState("");
  const [targetGrade, setTargetGrade] = useState("A");
  const [dailyStudyHours, setDailyStudyHours] = useState(2);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocument[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generationStep, setGenerationStep] = useState("Initializing...");
  const [generationProgress, setGenerationProgress] = useState(0);

  const startGeneration = async () => {
    setStep(3);
    generateStudyPlan();
  };

  const generateStudyPlan = async () => {
    try {
      const response = await fetch("/api/study/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examName,
          examDate: nextExamDate,
          targetGrade,
          dailyStudyHours,
          documentIds: uploadedDocs.filter(d => d.status === 'ready').map(d => d.id)
        }),
      });

      if (!response.ok) throw new Error("Failed to start generation");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.trim().startsWith("data: ")) {
            try {
              const data = JSON.parse(line.trim().substring(6));
              if (data.step) setGenerationStep(data.step);
              if (data.progress) setGenerationProgress(data.progress);
              if (data.planId) {
                router.push(`/study-path/${data.planId}`);
                return;
              }
              if (data.error) throw new Error(data.error);
            } catch (e) {}
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
      setStep(2);
    }
  };

  return (
    <div className="w-full flex-1 min-h-full flex flex-col container-premium section-spacing">
      <div className="mx-auto max-w-2xl w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">New Study Plan</h1>
          <p className="text-[var(--text-secondary)]">Let&apos;s build a path to your next big exam.</p>
        </div>

        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-sm">
          {step === 1 && (
            <section className="space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Target size={20} className="text-[var(--accent-blue)]" />
                Set your goal
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Exam Name</label>
                  <input
                    className={inputClass}
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. End Semester DBMS"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Exam Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={nextExamDate}
                      onChange={(e) => setNextExamDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Target Grade</label>
                    <select
                      className={inputClass}
                      value={targetGrade}
                      onChange={(e) => setTargetGrade(e.target.value)}
                    >
                      <option value="A+">A+ (Distinction)</option>
                      <option value="A">A (Excellent)</option>
                      <option value="B">B (Good)</option>
                      <option value="C">C (Pass)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-2 flex justify-between text-sm font-medium text-[var(--text-secondary)]">
                    <span>Daily Study Hours</span>
                    <span className="text-[var(--accent-blue)] font-bold">{dailyStudyHours}h / day</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    className="w-full accent-[var(--accent-blue)]"
                    value={dailyStudyHours}
                    onChange={(e) => setDailyStudyHours(parseInt(e.target.value))}
                  />
                </div>
              </div>
              <button 
                className="btn-premium w-full"
                disabled={!examName || !nextExamDate}
                onClick={() => setStep(2)}
              >
                Continue to Materials
                <ChevronRight size={18} />
              </button>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BookOpen size={20} className="text-[var(--accent-blue)]" />
                Add study materials
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Upload PDFs, notes or syllabus to build a precise plan.
              </p>
              
              <FileUpload onDocumentsChange={(docs) => setUploadedDocs(docs)} />

              {error && <p className="text-sm font-medium text-[var(--accent-red)]">⚠️ {error}</p>}

              <div className="flex gap-4">
                <button className={secondaryButtonClass} onClick={() => setStep(1)}>Back</button>
                <button 
                  className="btn-premium flex-1"
                  onClick={startGeneration}
                >
                  Build Study Path
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-8">
               <Zap size={48} className="text-[var(--accent-blue)] animate-pulse" />
               <div className="space-y-2">
                  <h3 className="text-2xl font-bold">AI is building your path</h3>
                  <p className="text-[var(--text-secondary)]">{generationStep}</p>
               </div>
               <div className="w-full max-w-sm space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                  <div 
                    className="h-full bg-[var(--accent-blue)] transition-all duration-500" 
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
                  {generationProgress}% complete
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
