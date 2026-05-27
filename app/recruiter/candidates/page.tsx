'use client';

import React, { useState, useEffect } from 'react';
import { Users, Search, Mail, Calendar, Loader2 } from 'lucide-react';

interface Candidate {
  user_id: string;
  email: string;
  created_at: string;
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        const res = await fetch('/api/recruiter/candidates');
        if (res.ok) {
          const data = await res.json();
          setCandidates(data.candidates || []);
        }
      } catch (err) {
        console.error('Failed to fetch candidates:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCandidates();
  }, []);

  const filtered = candidates.filter(
    (c) => c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-muted)' }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{
          fontSize: '1.75rem', fontWeight: 600, color: 'var(--color-ink)',
          letterSpacing: '-0.02em', fontFamily: 'var(--font-display)', marginBottom: '0.25rem'
        }}>
          Talent Pool
        </h1>
        <p style={{ color: 'var(--color-body)', fontSize: '0.875rem' }}>
          Students who opted to be visible to recruiters
        </p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative', maxWidth: '400px' }}>
          <Search size={16} style={{
            position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)',
            color: 'var(--color-muted)'
          }} />
          <input
            type="text"
            placeholder="Search by email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem',
              background: 'var(--color-surface-strong)', border: '1px solid var(--color-hairline)',
              borderRadius: 'var(--rounded-md)', color: 'var(--color-ink)',
              fontSize: '0.8125rem', outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Candidate count */}
      <div style={{
        fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-muted)',
        marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.04em'
      }}>
        {filtered.length} candidate{filtered.length !== 1 ? 's' : ''} found
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="card-premium" style={{
          padding: '3rem', textAlign: 'center', color: 'var(--color-muted)'
        }}>
          <Users size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <p style={{ fontSize: '0.875rem', fontWeight: 500 }}>
            {candidates.length === 0 ? 'No candidates available yet' : 'No matching candidates'}
          </p>
          <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
            Students must opt in to be visible in the talent pool
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {filtered.map((candidate) => (
            <div key={candidate.user_id} className="card-premium" style={{ padding: '1.25rem' }}>
              {/* Avatar */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem'
              }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: 'var(--rounded-full)',
                  background: 'var(--color-surface-strong)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1rem', fontWeight: 600, color: 'var(--color-muted)',
                  border: '1px solid var(--color-hairline)',
                }}>
                  {candidate.email.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                    {candidate.email.split('@')[0]}
                  </p>
                  <p style={{ fontSize: '0.6875rem', color: 'var(--color-muted)' }}>Student</p>
                </div>
              </div>

              {/* Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--color-body)' }}>
                  <Mail size={12} /> {candidate.email}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                  <Calendar size={12} />
                  Joined {new Date(candidate.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
