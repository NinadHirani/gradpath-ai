"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, BookOpen, Brain, HelpCircle, CheckCircle2, Zap, Loader2 } from "lucide-react";
import { FlashcardModule } from "@/app/components/interactive/FlashcardModule";
import { QuizModule } from "@/app/components/interactive/QuizModule";

export default function DailySessionPage() {
  const { planId } = useParams();
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const [notes, setNotes] = useState<string | null>(null);
  const [loadingNotes, setLoadingNotes] = useState(false);
  
  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [quizData, setQuizData] = useState<any[]>([]);
  const [loadingInteractive, setLoadingInteractive] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch(`/api/study/tasks?planId=${planId}`);
      const data = await res.json();
      setTasks(data.tasks || []);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const currentTask = tasks[currentTaskIndex];

  useEffect(() => {
    if (!currentTask) return;

    if (currentTask.task_type === 'learn') {
      fetchNotes(currentTask.topic_id);
    } else if (currentTask.task_type === 'practice' || currentTask.task_type === 'quiz') {
      fetchInteractiveData(currentTask.task_type, currentTask.topic?.document_id, currentTask.topic?.name);
    }
  }, [currentTaskIndex, tasks]);

  const fetchNotes = async (topicId: string) => {
    setLoadingNotes(true);
    try {
      const res = await fetch(`/api/study/topics/${topicId}/notes`);
      const data = await res.json();
      setNotes(data.notes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNotes(false);
    }
  };

  const fetchInteractiveData = async (type: string, documentId: string, topic: string) => {
    setLoadingInteractive(true);
    try {
      const res = await fetch('/api/study/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          documentId: documentId || '00000000-0000-0000-0000-000000000000', 
          type: type === 'practice' ? 'flashcards' : 'quiz',
          topic 
        })
      });
      const data = await res.json();
      if (type === 'practice') setFlashcards(data.flashcards || []);
      else setQuizData(data.quiz || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInteractive(false);
    }
  };

  const completeTask = async (score?: number) => {
    try {
      await fetch(`/api/study/tasks/${currentTask.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed', score })
      });
      
      const newTasks = [...tasks];
      newTasks[currentTaskIndex].status = 'completed';
      setTasks(newTasks);

      if (currentTaskIndex < tasks.length - 1) {
        setCurrentTaskIndex(currentTaskIndex + 1);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="p-12 text-center text-[var(--text-secondary)]">Loading today&apos;s session...</div>;
  if (tasks.length === 0) return <div className="p-12 text-center text-[var(--text-secondary)]">No tasks scheduled for today!</div>;

  return (
    <div className="w-full flex-1 min-h-full flex flex-col container-premium section-spacing">
      <div className="mx-auto max-w-4xl w-full space-y-8">
        {/* Progress Header */}
        <div className="flex items-center justify-between">
          <button 
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ChevronLeft size={18} />
            Back to Plan
          </button>
          <div className="flex items-center gap-4">
            <div className="flex gap-1.5">
              {tasks.map((t, i) => (
                <div 
                  key={t.id} 
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentTaskIndex ? "w-8 bg-[var(--accent-blue)]" : (t.status === 'completed' ? "w-2 bg-[var(--accent-green)]" : "w-2 bg-[var(--bg-tertiary)]")
                  }`}
                />
              ))}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
              {currentTaskIndex + 1} of {tasks.length}
            </span>
          </div>
        </div>

        {/* Task Content */}
        <div className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-[var(--shadow-lg)]">
          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[rgba(16,163,249,0.1)] text-[var(--accent-blue)]">
              {currentTask.task_type === 'learn' && <BookOpen size={24} />}
              {currentTask.task_type === 'practice' && <Brain size={24} />}
              {currentTask.task_type === 'quiz' && <HelpCircle size={24} />}
              {currentTask.task_type === 'review' && <Zap size={24} />}
              {currentTask.task_type === 'mock_test' && <CheckCircle2 size={24} />}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">{currentTask.topic?.name}</h2>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
                  Task Type:
                </span>
                <span className="rounded-full bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  {currentTask.task_type}
                </span>
              </div>
            </div>
          </div>

          <div className="min-h-[400px]">
            {currentTask.status === 'completed' && currentTaskIndex === tasks.length - 1 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
                <div className="relative">
                  <div className="absolute inset-0 animate-ping rounded-full bg-[var(--accent-green)] opacity-20"></div>
                  <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[rgba(34,197,94,0.1)] text-[var(--accent-green)]">
                    <CheckCircle2 size={48} />
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-3xl font-bold">Daily Goal Reached!</h3>
                  <p className="text-[var(--text-secondary)]">You&apos;ve completed all tasks for today. Your readiness score is increasing! 🔥</p>
                </div>
                <button 
                  onClick={() => router.push(`/study-path/${planId}`)}
                  className="btn-premium px-10"
                >
                  Back to Study Path
                </button>
              </div>
            ) : (
              <>
                {currentTask.task_type === 'learn' && (
                  <div className="space-y-6">
                    {loadingNotes ? (
                      <div className="space-y-4 py-8">
                        <div className="h-4 bg-[var(--bg-tertiary)] rounded w-3/4 animate-pulse"></div>
                        <div className="h-4 bg-[var(--bg-tertiary)] rounded w-1/2 animate-pulse"></div>
                        <div className="h-32 bg-[var(--bg-tertiary)] rounded w-full animate-pulse"></div>
                      </div>
                    ) : (
                      <div className="prose prose-invert max-w-none">
                        <div className="whitespace-pre-wrap text-[var(--text-primary)] leading-relaxed bg-[var(--bg-tertiary)] p-6 rounded-xl border border-[var(--border-subtle)]">
                          {notes || "No notes available for this topic."}
                        </div>
                        <div className="mt-8 flex justify-center">
                          <button 
                            onClick={() => completeTask()}
                            className="btn-premium px-12"
                          >
                            Mark as Learned
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(currentTask.task_type === 'practice' || currentTask.task_type === 'quiz') && (
                  <div className="flex flex-col items-center justify-center min-h-[300px]">
                    {loadingInteractive ? (
                      <div className="flex flex-col items-center gap-4 py-12">
                        <Loader2 className="animate-spin text-[var(--accent-blue)]" size={40} />
                        <p className="text-sm font-medium text-[var(--text-secondary)]">AI is preparing your {currentTask.task_type}...</p>
                      </div>
                    ) : (
                      <>
                        {currentTask.task_type === 'practice' && (
                          <FlashcardModule 
                            flashcards={flashcards} 
                            onClose={() => completeTask()}
                          />
                        )}
                        {currentTask.task_type === 'quiz' && (
                          <QuizModule 
                            quizData={quizData}
                            onClose={() => completeTask()}
                          />
                        )}
                      </>
                    )}
                  </div>
                )}

                {(currentTask.task_type === 'review' || currentTask.task_type === 'mock_test') && (
                  <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
                     <p className="text-[var(--text-secondary)]">Review and Mock Test modules coming soon. Mark as complete for now.</p>
                     <button 
                        onClick={() => completeTask()}
                        className="btn-premium px-12"
                      >
                        Complete Task
                      </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
