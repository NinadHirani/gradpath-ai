'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, BarChart3, MessageCircle, FileText, Map, TrendingUp, UserPlus, Search, Crown, Loader2, Plus, ArrowRight } from 'lucide-react';
import { useRazorpay } from '@/lib/useRazorpay';
import { ClassCard } from '@/app/components/ClassCard';

interface StudentProfile {
  user_id: string;
  email: string;
  created_at: string;
}

interface Class {
  id: string;
  name: string;
  description: string;
  access_code: string;
  created_at: string;
  enrollments: { count: number }[];
}

interface Analytics {
  totalStudents: number;
  activeStudents: number;
  todayStats: {
    totalChats: number;
    totalDocuments: number;
    totalRoadmaps: number;
  };
  tierDistribution: Record<string, number>;
}

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState<'classes' | 'students'>('classes');
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tier, setTier] = useState<string>('free');
  
  // Create Class State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassDesc, setNewClassDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const { initiateCheckout, isLoading: isLoadingCheckout } = useRazorpay();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsRes, classesRes, analyticsRes, authRes] = await Promise.all([
          fetch('/api/teacher/students'),
          fetch('/api/teacher/classes'),
          fetch('/api/teacher/analytics'),
          fetch('/api/auth/me'),
        ]);

        if (studentsRes.ok) {
          const data = await studentsRes.json();
          setStudents(data.students || []);
        }

        if (classesRes.ok) {
          const data = await classesRes.json();
          setClasses(data.classes || []);
        }

        if (analyticsRes.ok) {
          const data = await analyticsRes.json();
          setAnalytics(data);
        }

        if (authRes.ok) {
          const authData = await authRes.json();
          if (authData.tier) setTier(authData.tier);
        }
      } catch (err) {
        console.error('Failed to fetch teacher data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch('/api/teacher/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newClassName, description: newClassDesc }),
      });

      if (res.ok) {
        const data = await res.json();
        setClasses([data.class, ...classes]);
        setIsCreateModalOpen(false);
        setNewClassName('');
        setNewClassDesc('');
      }
    } catch (err) {
      console.error('Failed to create class:', err);
    } finally {
      setCreating(false);
    }
  };

  const filteredStudents = students.filter(
    (s) => s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredClasses = classes.filter(
    (c) => c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-muted)' }} />
      </div>
    );
  }

  return (
    <div className="container-premium" style={{ paddingTop: '6rem', paddingBottom: '4rem', minHeight: '100vh' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: '40px', height: '40px', borderRadius: 'var(--rounded-lg)',
              background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7', fontSize: '1.25rem'
            }}>
              👨‍🏫
            </span>
            <div>
              <h1 style={{
                fontSize: '2rem', fontWeight: 600, color: 'var(--color-ink)',
                letterSpacing: '-0.02em', fontFamily: 'var(--font-display)'
              }}>
                Teacher Dashboard
              </h1>
              <p style={{ color: 'var(--color-body)', fontSize: '0.875rem' }}>
                Manage your classes and monitor student growth
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          <span>New Class</span>
        </button>
      </div>

      {/* Analytics Cards */}
      <div style={{ position: 'relative' }}>
        {tier === 'free' && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            background: 'var(--color-surface)', opacity: 0.95,
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            zIndex: 10, borderRadius: 'var(--rounded-xl)'
          }}>
            <Crown size={24} style={{ color: '#a855f7', marginBottom: '8px' }} />
            <h4 style={{ fontWeight: 600, color: 'var(--color-ink)' }}>Premium Analytics</h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-body)', marginBottom: '12px' }}>
              Upgrade to Teacher Premium to view detailed student analytics
            </p>
            <button 
              onClick={() => initiateCheckout({ planId: 'premium_annual' })}
              disabled={isLoadingCheckout}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
              style={{ padding: '8px 16px', height: '36px', fontSize: '14px' }}
            >
              {isLoadingCheckout ? <Loader2 size={16} className="animate-spin" /> : 'Upgrade Now'}
            </button>
          </div>
        )}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '1rem', marginBottom: '2.5rem', filter: tier === 'free' ? 'blur(4px)' : 'none',
          pointerEvents: tier === 'free' ? 'none' : 'auto'
        }}>
          <StatCard icon={<Users size={20} />} label="Total Students" value={analytics?.totalStudents ?? 0} color="#a855f7" />
          <StatCard icon={<TrendingUp size={20} />} label="Active (7 days)" value={analytics?.activeStudents ?? 0} color="#22c55e" />
          <StatCard icon={<MessageCircle size={20} />} label="Chats Today" value={analytics?.todayStats.totalChats ?? 0} color="#3b82f6" />
          <StatCard icon={<FileText size={20} />} label="Docs Today" value={analytics?.todayStats.totalDocuments ?? 0} color="#f59e0b" />
          <StatCard icon={<Map size={20} />} label="Roadmaps Today" value={analytics?.todayStats.totalRoadmaps ?? 0} color="#ef4444" />
        </div>
      </div>

      {/* Tabs & Search */}
      <div style={{ 
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
        marginBottom: '1.5rem', borderBottom: '1px solid var(--color-hairline)' 
      }}>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <TabButton 
            active={activeTab === 'classes'} 
            onClick={() => setActiveTab('classes')} 
            label="Your Classes" 
            count={classes.length} 
          />
          <TabButton 
            active={activeTab === 'students'} 
            onClick={() => setActiveTab('students')} 
            label="All Students" 
            count={students.length} 
          />
        </div>

        <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
          <Search size={14} style={{
            position: 'absolute', left: '0.625rem', top: '50%', transform: 'translateY(-50%)',
            color: 'var(--color-muted)'
          }} />
          <input
            type="text"
            placeholder={activeTab === 'classes' ? "Search classes..." : "Search students..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '0.5rem 0.75rem 0.5rem 2rem', width: '240px',
              background: 'var(--color-surface-strong)', border: '1px solid var(--color-hairline)',
              borderRadius: 'var(--rounded-md)', color: 'var(--color-ink)',
              fontSize: '0.75rem', outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'classes' ? (
        filteredClasses.length === 0 ? (
          <EmptyState 
            icon="📚" 
            title="No classes found" 
            description={classes.length === 0 ? "You haven't created any classes yet." : "No classes match your search."}
            action={classes.length === 0 ? { label: "Create Your First Class", onClick: () => setIsCreateModalOpen(true) } : undefined}
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {filteredClasses.map((cls) => (
              <ClassCard 
                key={cls.id}
                id={cls.id}
                name={cls.name}
                description={cls.description}
                studentCount={cls.enrollments?.[0]?.count || 0}
                accessCode={cls.access_code}
                createdAt={cls.created_at}
              />
            ))}
          </div>
        )
      ) : (
        <div className="card-premium" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--color-surface-strong)', borderBottom: '1px solid var(--color-hairline)' }}>
                <th style={thStyle}>Student Email</th>
                <th style={thStyle}>Enrollment Date</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.user_id} style={{ borderBottom: '1px solid var(--color-hairline-soft)' }}>
                  <td style={tdStyle}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-ink)' }}>{student.email}</span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--color-muted)' }}>
                      {new Date(student.created_at).toLocaleDateString()}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ 
                      fontSize: '0.6875rem', fontWeight: 600, padding: '2px 8px', 
                      borderRadius: 'var(--rounded-pill)', background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e'
                    }}>Active</span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <Link href={`/teacher/student/${student.user_id}`} style={{ color: 'var(--color-muted)' }}>
                      <ArrowRight size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredStudents.length === 0 && (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-muted)' }}>
              No students found.
            </div>
          )}
        </div>
      )}

      {/* Create Class Modal */}
      {isCreateModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card-premium" style={{ width: '100%', maxWidth: '440px', padding: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '0.5rem' }}>
              Create New Class
            </h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-body)', marginBottom: '1.5rem' }}>
              Students will use a unique code to join this class.
            </p>

            <form onSubmit={handleCreateClass} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>
                  Class Name
                </label>
                <input 
                  type="text" 
                  placeholder="e.g. Data Structures - Section A"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>
                  Description (Optional)
                </label>
                <textarea 
                  placeholder="Course details, schedule, etc."
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  style={{ ...inputStyle, minHeight: '80px', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="btn-secondary" 
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={creating}
                  className="btn-primary" 
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {creating ? <Loader2 size={18} className="animate-spin" /> : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* --- Helper Components --- */

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string; }) {
  return (
    <div className="card-premium" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.75rem' }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: '36px', height: '36px', borderRadius: 'var(--rounded-lg)',
          background: `${color}15`, color: color,
        }}>
          {icon}
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-ink)', letterSpacing: '-0.02em' }}>
        {value}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number; }) {
  return (
    <button 
      onClick={onClick}
      style={{
        padding: '0.75rem 0',
        borderBottom: `2px solid ${active ? 'var(--color-ink)' : 'transparent'}`,
        color: active ? 'var(--color-ink)' : 'var(--color-muted)',
        fontSize: '0.875rem',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'all 0.2s ease',
        cursor: 'pointer'
      }}
    >
      {label}
      <span style={{ 
        fontSize: '0.6875rem', background: active ? 'var(--color-ink)' : 'var(--color-surface-strong)', 
        color: active ? 'white' : 'var(--color-muted)', padding: '1px 6px', borderRadius: '4px' 
      }}>
        {count}
      </span>
    </button>
  );
}

function EmptyState({ icon, title, description, action }: { icon: string; title: string; description: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div style={{ textAlign: 'center', padding: '5rem 2rem', background: 'var(--color-surface-soft)', borderRadius: 'var(--rounded-xl)', border: '1px dashed var(--color-hairline)' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{icon}</div>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ fontSize: '0.875rem', color: 'var(--color-body)', marginBottom: '1.5rem', maxWidth: '300px', margin: '0 auto 1.5rem' }}>{description}</p>
      {action && (
        <button onClick={action.onClick} className="btn-primary" style={{ margin: '0 auto' }}>
          {action.label}
        </button>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.6875rem',
  fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const tdStyle: React.CSSProperties = {
  padding: '1rem', textAlign: 'left',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '0.75rem',
  background: 'var(--color-surface-strong)', border: '1px solid var(--color-hairline)',
  borderRadius: 'var(--rounded-md)', color: 'var(--color-ink)',
  fontSize: '0.875rem', outline: 'none',
};
