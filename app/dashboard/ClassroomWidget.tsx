'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Loader2, CheckCircle2, XCircle, ArrowRight, ArrowLeft, Users } from 'lucide-react';
import { ClassMessagingHub } from '@/app/components/ClassMessagingHub';

interface EnrolledClass {
  id: string;
  name: string;
  teacher_name?: string;
  enrolled_at: string;
}

export function ClassroomWidget({ userId }: { userId: string }) {
  const [classes, setClasses] = useState<EnrolledClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  useEffect(() => {
    fetchEnrolled();
  }, []);

  const fetchEnrolled = async () => {
    try {
      const res = await fetch('/api/student/classes');
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
      }
    } catch (err) {
      console.error('Failed to fetch enrolled classes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) return;

    setJoining(true);
    setMessage(null);

    try {
      const res = await fetch('/api/student/join-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: `Successfully joined ${data.className}!` });
        fetchEnrolled();
        setTimeout(() => setIsJoinModalOpen(false), 2000);
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to join class' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error — try again' });
    } finally {
      setJoining(false);
    }
  };

  if (loading) return null;

  if (selectedClassId) {
    const classInfo = classes.find(c => c.id === selectedClassId);
    return (
      <section className="mb-8 card-premium" style={{ padding: '1.5rem', minHeight: '500px' }}>
        <div className="flex items-center gap-3 mb-6">
          <button 
            onClick={() => setSelectedClassId(null)}
            className="p-2 hover:bg-[var(--color-surface-strong)] rounded-full transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-ink)' }}>
              {classInfo?.name}
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
              Classroom Feed & Q&A
            </p>
          </div>
        </div>
        <ClassMessagingHub classId={selectedClassId} isTeacher={false} />
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Users size={20} className="text-[var(--accent-purple)]" />
          Your Classroom
        </h2>
        <button
          onClick={() => setIsJoinModalOpen(true)}
          className="rounded-full border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.12)] px-3 py-1 text-xs text-[var(--accent-blue)] transition hover:bg-[rgba(16,163,249,0.18)] flex items-center gap-1"
        >
          <Plus size={14} /> Join Class
        </button>
      </div>

      {classes.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-8 text-center">
          <BookOpen size={40} className="mx-auto mb-4 text-[var(--text-tertiary)] opacity-30" />
          <p className="text-sm text-[var(--text-secondary)] mb-1">Not enrolled in any classes yet.</p>
          <p className="text-xs text-[var(--text-tertiary)] mb-4">Ask your teacher for a 6-digit access code to join.</p>
          <button 
            onClick={() => setIsJoinModalOpen(true)}
            className="btn-secondary text-xs"
          >
            Enter Access Code
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classes.map((cls) => (
            <div 
              key={cls.id} 
              onClick={() => setSelectedClassId(cls.id)}
              className="group rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 flex justify-between items-center hover:border-[var(--text-secondary)] transition-all cursor-pointer hover:shadow-md"
            >
              <div>
                <h3 className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] transition-colors">{cls.name}</h3>
                <p className="text-xs text-[var(--text-tertiary)]">Joined {new Date(cls.enrolled_at).toLocaleDateString()}</p>
              </div>
              <ArrowRight size={16} className="text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
            </div>
          ))}
        </div>
      )}

      {/* Join Class Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Join a Class</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-6">Enter the access code provided by your teacher.</p>

            <form onSubmit={handleJoinClass} className="space-y-4">
              <input
                type="text"
                placeholder="e.g. ABC123"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                maxLength={6}
                required
                className="w-full rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-strong)] px-4 py-2 text-center text-xl font-bold tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--text-secondary)]"
              />

              {message && (
                <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  message.type === 'success' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                }`}>
                  {message.type === 'success' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {message.text}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJoinModalOpen(false)}
                  className="flex-1 rounded-lg border border-[var(--color-hairline)] py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--color-surface-strong)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="flex-1 rounded-lg bg-[var(--text-primary)] py-2 text-sm font-medium text-[var(--color-surface)] hover:opacity-90 disabled:opacity-50"
                >
                  {joining ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Join Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
