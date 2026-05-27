'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Briefcase, Users, Clock, PlusCircle, Eye, Loader2 } from 'lucide-react';
import { useRazorpay } from '@/lib/useRazorpay';

interface Job {
  id: string;
  title: string;
  company: string;
  required_skills: string[];
  location: string;
  salary_range: string;
  posted_at: string;
  expires_at: string;
  is_active: boolean;
}

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState<string>('free');
  const { initiateCheckout, isLoading: isLoadingCheckout } = useRazorpay();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const [jobsRes, authRes] = await Promise.all([
          fetch('/api/recruiter/jobs'),
          fetch('/api/auth/me'),
        ]);
        
        if (jobsRes.ok) {
          const data = await jobsRes.json();
          setJobs(data.jobs || []);
        }

        if (authRes.ok) {
          const authData = await authRes.json();
          if (authData.tier) setTier(authData.tier);
        }
      } catch (err) {
        console.error('Failed to fetch jobs:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  const activeJobs = jobs.filter((j) => j.is_active);
  const expiredJobs = jobs.filter((j) => !j.is_active);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-muted)' }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{
          fontSize: '1.75rem', fontWeight: 600, color: 'var(--color-ink)',
          letterSpacing: '-0.02em', fontFamily: 'var(--font-display)', marginBottom: '0.25rem'
        }}>
          Recruiter Dashboard
        </h1>
        <p style={{ color: 'var(--color-body)', fontSize: '0.875rem' }}>
          Manage your job postings and find top talent
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card-premium" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Briefcase size={18} style={{ color: '#3b82f6' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Jobs</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-ink)' }}>{activeJobs.length}</div>
        </div>
        <div className="card-premium" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Clock size={18} style={{ color: '#f59e0b' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Expired</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-ink)' }}>{expiredJobs.length}</div>
        </div>
        <div className="card-premium" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Users size={18} style={{ color: '#22c55e' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Posts</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-ink)' }}>{jobs.length}</div>
        </div>
      </div>

      {/* Quick Action */}
      <div style={{ position: 'relative' }}>
        {tier === 'free' && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            background: 'var(--color-surface)', opacity: 0.95,
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            zIndex: 10, borderRadius: 'var(--rounded-xl)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                Upgrade to Premium to post jobs
              </p>
              <button 
                onClick={() => initiateCheckout({ planId: 'premium_annual' })}
                disabled={isLoadingCheckout}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
                style={{ padding: '6px 12px', height: '32px', fontSize: '13px' }}
              >
                {isLoadingCheckout ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  'Upgrade'
                )}
              </button>
            </div>
          </div>
        )}
        <div className="card-premium" style={{
          padding: '1.25rem 1.5rem', marginBottom: '2rem',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'var(--color-surface-strong)',
          filter: tier === 'free' ? 'blur(4px)' : 'none',
          pointerEvents: tier === 'free' ? 'none' : 'auto'
        }}>
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '0.125rem' }}>
              Ready to hire?
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
              Post a new job and reach students across India
            </p>
          </div>
          <Link href="/recruiter/jobs/create" className="btn-primary">
            <PlusCircle size={16} /> Post a Job
          </Link>
        </div>
      </div>

      {/* Job Listings */}
      <div>
        <h2 style={{
          fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-muted)',
          textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem'
        }}>
          Your Job Postings
        </h2>

        {jobs.length === 0 ? (
          <div className="card-premium" style={{
            padding: '3rem', textAlign: 'center', color: 'var(--color-muted)'
          }}>
            <Briefcase size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p style={{ fontSize: '0.875rem', fontWeight: 500 }}>No job postings yet</p>
            <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
              Create your first job posting to start finding talent
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {jobs.map((job) => (
              <div key={job.id} className="card-premium" style={{
                padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                      {job.title}
                    </h3>
                    <span style={{
                      padding: '0.125rem 0.5rem', borderRadius: 'var(--rounded-pill)',
                      fontSize: '0.6875rem', fontWeight: 600,
                      background: job.is_active ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: job.is_active ? '#22c55e' : '#ef4444',
                      border: `1px solid ${job.is_active ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                    }}>
                      {job.is_active ? 'Active' : 'Expired'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--color-body)' }}>
                    {job.company} {job.location ? `• ${job.location}` : ''}
                  </p>
                  {job.required_skills.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.375rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                      {job.required_skills.slice(0, 4).map((skill) => (
                        <span key={skill} style={{
                          padding: '0.125rem 0.5rem', borderRadius: 'var(--rounded-pill)',
                          fontSize: '0.6875rem', fontWeight: 500,
                          background: 'var(--color-surface-strong)', color: 'var(--color-body)',
                          border: '1px solid var(--color-hairline)',
                        }}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--color-muted)' }}>
                    Posted {new Date(job.posted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
