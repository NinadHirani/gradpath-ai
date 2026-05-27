'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Users, ArrowLeft, Trash2, Mail, Calendar, ExternalLink, Loader2, BookOpen, AlertCircle, TrendingUp } from 'lucide-react';
import { ClassMessagingHub } from '@/app/components/ClassMessagingHub';

interface Student {
  user_id: string;
  email: string;
  subscription_tier: string;
  enrolled_at: string;
  learning_patterns?: any;
}

interface ClassData {
  id: string;
  name: string;
  description: string;
  access_code: string;
  created_at: string;
}

export default function ClassDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'roster' | 'messages'>('roster');
  const [classInfo, setClassInfo] = useState<ClassData | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchClassDetails = async () => {
      try {
        const res = await fetch(`/api/teacher/classes/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setClassInfo(data.class);
          setStudents(data.students || []);
        } else {
          router.push('/teacher/dashboard');
        }
      } catch (err) {
        console.error('Failed to fetch class details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) fetchClassDetails();
  }, [params.id, router]);

  const handleDeleteClass = async () => {
    if (!confirm('Are you sure you want to delete this class? All student enrollments will be removed.')) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/teacher/classes/${params.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/teacher/dashboard');
      }
    } catch (err) {
      console.error('Failed to delete class:', err);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-muted)' }} />
      </div>
    );
  }

  if (!classInfo) return null;

  return (
    <div className="container-premium" style={{ paddingTop: '6rem', paddingBottom: '4rem', minHeight: '100vh' }}>
      {/* Navigation */}
      <Link href="/teacher/dashboard" style={{ 
        display: 'inline-flex', alignItems: 'center', gap: '0.5rem', 
        color: 'var(--color-muted)', fontSize: '0.875rem', fontWeight: 500,
        marginBottom: '2rem', transition: 'color 0.2s ease'
      }} className="hover:text-ink">
        <ArrowLeft size={16} />
        Back to Dashboard
      </Link>

      {/* Header section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }}>
        <div>
          <h1 style={{ 
            fontSize: '2.5rem', fontWeight: 700, color: 'var(--color-ink)', 
            letterSpacing: '-0.03em', marginBottom: '0.75rem', fontFamily: 'var(--font-display)'
          }}>
            {classInfo.name}
          </h1>
          <p style={{ color: 'var(--color-body)', fontSize: '1rem', maxWidth: '600px' }}>
            {classInfo.description || 'Manage students and monitor their learning progress for this class.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ 
            padding: '0.75rem 1.25rem', background: 'var(--color-surface-strong)', 
            borderRadius: 'var(--rounded-lg)', border: '1px solid var(--color-hairline)',
            display: 'flex', flexDirection: 'column', alignItems: 'flex-end'
          }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase' }}>Join Code</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', fontFamily: 'monospace' }}>{classInfo.access_code}</span>
          </div>
          <button 
            onClick={handleDeleteClass}
            disabled={deleting}
            className="btn-secondary" 
            style={{ color: '#ef4444', height: 'fit-content' }}
          >
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={18} />}
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <MiniStat icon={<Users size={18} />} label="Enrolled Students" value={students.length} />
        <MiniStat icon={<TrendingUp size={18} />} label="Average Progress" value="68%" />
        <MiniStat icon={<AlertCircle size={18} />} label="At Risk" value={students.filter(s => s.subscription_tier === 'free').length} subtext="Free users" />
        <MiniStat icon={<Calendar size={18} />} label="Created On" value={new Date(classInfo.created_at).toLocaleDateString()} />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem', borderBottom: '1px solid var(--color-hairline)' }}>
        <button 
          onClick={() => setActiveTab('roster')} 
          style={{ ...tabStyle, borderBottomColor: activeTab === 'roster' ? 'var(--color-ink)' : 'transparent', color: activeTab === 'roster' ? 'var(--color-ink)' : 'var(--color-muted)' }}
        >
          Student Roster
        </button>
        <button 
          onClick={() => setActiveTab('messages')} 
          style={{ ...tabStyle, borderBottomColor: activeTab === 'messages' ? 'var(--color-ink)' : 'transparent', color: activeTab === 'messages' ? 'var(--color-ink)' : 'var(--color-muted)' }}
        >
          Broadcasts & Q&A
        </button>
      </div>

      {/* Main Content Area */}
      {activeTab === 'roster' ? (
        <div className="card-premium" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '1.5rem' }}>
            Class Roster
          </h3>
          
          {students.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-muted)' }}>
              <Users size={40} style={{ margin: '0 auto 1rem', opacity: 0.2 }} />
              <p>No students have joined this class yet.</p>
              <p style={{ fontSize: '0.875rem' }}>Share the code <strong>{classInfo.access_code}</strong> with your students.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-hairline)' }}>
                    <th style={thStyle}>Student</th>
                    <th style={thStyle}>Plan</th>
                    <th style={thStyle}>Joined</th>
                    <th style={thStyle}>Progress</th>
                    <th style={thStyle}></th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.user_id} style={{ borderBottom: '1px solid var(--color-hairline-soft)' }}>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.9375rem', fontWeight: 500, color: 'var(--color-ink)' }}>{student.email}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>ID: {student.user_id.slice(0, 8)}...</span>
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ 
                          fontSize: '0.6875rem', fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--rounded-pill)',
                          background: student.subscription_tier === 'premium' ? 'rgba(59, 130, 246, 0.1)' : 'var(--color-surface-strong)',
                          color: student.subscription_tier === 'premium' ? '#3b82f6' : 'var(--color-muted)',
                          border: `1px solid ${student.subscription_tier === 'premium' ? 'rgba(59, 130, 246, 0.2)' : 'var(--color-hairline)'}`,
                          textTransform: 'capitalize'
                        }}>
                          {student.subscription_tier}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--color-muted)' }}>
                          {new Date(student.enrolled_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{ flex: 1, height: '6px', background: 'var(--color-hairline)', borderRadius: '3px', overflow: 'hidden', minWidth: '80px' }}>
                            <div style={{ width: '45%', height: '100%', background: 'var(--color-ink)' }}></div>
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-ink)' }}>45%</span>
                        </div>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <Link href={`/teacher/student/${student.user_id}`} className="hover:text-ink" style={{ color: 'var(--color-muted)', transition: 'color 0.2s ease' }}>
                          <ExternalLink size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <ClassMessagingHub classId={params.id as string} isTeacher={true} />
      )}
    </div>
  );
}

/* --- Helper Components --- */

function MiniStat({ icon, label, value, subtext }: { icon: React.ReactNode; label: string; value: string | number; subtext?: string }) {
  return (
    <div className="card-premium" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color: 'var(--color-muted)' }}>
        {icon}
        <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
        <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-ink)' }}>{value}</span>
        {subtext && <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>{subtext}</span>}
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.6875rem',
  fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const tdStyle: React.CSSProperties = {
  padding: '1.25rem 1rem', textAlign: 'left',
};

const tabStyle: React.CSSProperties = {
  padding: '0.75rem 0',
  fontSize: '0.875rem',
  fontWeight: 600,
  borderBottom: '2px solid transparent',
  transition: 'all 0.2s ease',
  cursor: 'pointer',
  background: 'none',
  border: 'none',
  outline: 'none',
};
