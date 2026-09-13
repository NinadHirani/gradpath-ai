"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import ChatPanel from "./components/ChatPanel";
import FileUpload from "./components/FileUpload";
import ErrorBoundary from "./components/ErrorBoundary";
import { QuizModule } from "./components/interactive/QuizModule";
import { FlashcardModule } from "./components/interactive/FlashcardModule";
import { deleteAllDocuments } from "@/lib/documents";
import type { ChatMode, UploadedDocument } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<ChatMode>("study");

  useEffect(() => {
    const saved = localStorage.getItem("chat_mode") as ChatMode;
    if (saved) {
      setActiveMode(saved);
    }

    const handler = (e: Event) => {
      const newMode = (e as CustomEvent).detail as ChatMode;
      setActiveMode(newMode);
    };

    window.addEventListener("chat_mode_change", handler);
    return () => window.removeEventListener("chat_mode_change", handler);
  }, []);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [showUpload, setShowUpload] = useState(false);

  // Study Modal State
  const [activeStudyDocId, setActiveStudyDocId] = useState<string | null>(null);
  const [activeStudyType, setActiveStudyType] = useState<'quiz' | 'flashcards' | null>(null);
  const [studyData, setStudyData] = useState<any>(null);
  const [isGeneratingStudy, setIsGeneratingStudy] = useState(false);

  // Onboarding State
  const [showOnboardingBanner, setShowOnboardingBanner] = useState(false);

  useEffect(() => {
    const done = window.localStorage.getItem("onboarding_done");
    const deferred = window.localStorage.getItem("onboarding_deferred");

    // Show banner if onboarding is incomplete and user hasn't deferred
    if (!done && !deferred) {
      setShowOnboardingBanner(true);
    }
  }, []);

  // Auto-load existing documents on mount
  useEffect(() => {
    async function fetchExistingDocuments() {
      try {
        const response = await fetch("/api/documents");
        const data = await response.json();
        if (data.documents && data.documents.length > 0) {
          const existingDocs: UploadedDocument[] = data.documents.map((doc: any) => ({
            id: doc.id,
            name: doc.name,
            type: doc.type || "application/pdf",
            status: doc.status || "ready",
            chunkCount: doc.chunkCount || 0,
          }));
          setDocuments(existingDocs);
        }
      } catch (error) {
        console.error("[Home] Error fetching existing documents:", error);
      }
    }
    fetchExistingDocuments();
  }, []);

  const handleDocumentsChange = useCallback((docs: UploadedDocument[]) => {
    setDocuments(docs);
  }, []);

  const handleClearDocuments = useCallback(async () => {
    // Clear local state first
    setDocuments([]);

    try {
      await deleteAllDocuments();
    } catch (error) {
      console.error("[Home] Error clearing documents:", error);
    }
  }, []);

  const handleRequestUpload = useCallback(() => {
    setShowUpload(true);
  }, []);

  const handleGenerateStudyMaterial = useCallback(async (docId: string, type: 'quiz' | 'flashcards') => {
    setActiveStudyDocId(docId);
    setActiveStudyType(type);
    setIsGeneratingStudy(true);
    setStudyData(null);
    try {
      const res = await fetch('/api/study/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId, type })
      });
      const data = await res.json();
      if (type === 'quiz') setStudyData(data.quiz);
      if (type === 'flashcards') setStudyData(data.flashcards);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingStudy(false);
    }
  }, []);

  const closeStudyModal = () => {
    setActiveStudyDocId(null);
    setActiveStudyType(null);
    setStudyData(null);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full w-full overflow-hidden p-0 m-0 bg-transparent">
      <style dangerouslySetInnerHTML={{ __html: `
        .gradpath-main {
          overflow-y: hidden !important;
        }
      `}} />
      {/* Onboarding Banner */}
      {showOnboardingBanner && (
        <div className="onboarding-banner card-premium mx-6 mt-4">
          <div className="onboarding-banner-content">
            <span className="onboarding-banner-icon">👤</span>
            <div className="onboarding-banner-text">
              <p className="onboarding-banner-title text-sm font-semibold">Complete your profile</p>
              <p className="onboarding-banner-desc text-xs text-[var(--text-secondary)]">2 min setup to get personalized study recommendations</p>
            </div>
          </div>
          <div className="onboarding-banner-actions">
            <button
              onClick={() => router.push("/onboarding")}
              className="btn-premium px-4 py-2 text-xs"
            >
              Start Setup
            </button>
            <button
              onClick={() => {
                window.localStorage.setItem("onboarding_deferred", "true");
                document.cookie = "onboarding_deferred=true; path=/; max-age=31536000; SameSite=Lax";
                setShowOnboardingBanner(false);
              }}
              className="header-btn text-xs px-3 py-1.5"
            >
              Skip for now
            </button>
          </div>
        </div>
      )}

      {/* File Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">Upload Study Materials</h3>
              <button 
                onClick={() => setShowUpload(false)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
            <FileUpload onDocumentsChange={handleDocumentsChange} onGenerateStudyMaterial={handleGenerateStudyMaterial} />
          </div>
        </div>
      )}



      {/* Study Modal */}
      {activeStudyType && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-2xl">
            <button onClick={closeStudyModal} className="absolute right-4 top-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Close</button>

            {isGeneratingStudy ? (
              <div className="py-20 flex flex-col items-center justify-center">
                <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-blue)] border-t-transparent"></div>
                <p className="text-lg font-medium text-[var(--text-primary)]">Generating your {activeStudyType}...</p>
                <p className="mt-2 max-w-md text-center text-sm text-[var(--text-secondary)]">
                  Our AI is reading through the document and finding the best material to test your knowledge.
                </p>
              </div>
            ) : studyData ? (
              <>
                <div className="mb-4">
                  <h2 className="text-2xl font-bold capitalize text-[var(--text-primary)]">{activeStudyType} Session</h2>
                  <p className="text-sm text-[var(--text-secondary)]">Test your knowledge on the document material.</p>
                </div>
                {activeStudyType === 'quiz' && <QuizModule quizData={studyData} onClose={closeStudyModal} />}
                {activeStudyType === 'flashcards' && <FlashcardModule flashcards={studyData} onClose={closeStudyModal} />}
              </>
            ) : (
              <div className="py-20 text-center">
                <p className="mb-4 text-[var(--accent-red)]">Failed to generate {activeStudyType}. Please try again.</p>
                <button onClick={closeStudyModal} className="btn-premium">Close</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chat Area (Expanded) */}
      <div className="flex-1 overflow-hidden flex flex-col relative">
        <ErrorBoundary>
          <Suspense fallback={<div className="flex-1 flex items-center justify-center text-zinc-500">Loading chat...</div>}>
            <ChatPanel
              activeMode={activeMode}
              documents={documents}
              onRequestUpload={handleRequestUpload}
              onClearDocuments={handleClearDocuments}
              onDocumentsChange={handleDocumentsChange}
            />
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
