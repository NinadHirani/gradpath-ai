import { supabase } from '@/lib/supabase';
import React from 'react';

// Define Student Interface for Dashboard
interface StudentProfile {
  name?: string;
  university?: string;
  degree?: string;
  weak_areas?: string[];
  [key: string]: any;
}

// Mock function for now, until full auth context is built
async function getStudentsForInstitute(licenseId: string): Promise<StudentProfile[]> {
  const { data, error } = await supabase.from('student_profiles').select('*').limit(10);
  if (error) {
    console.error('Error fetching students:', error);
    return [];
  }
  return data || [];
}

export default async function TeacherDashboard() {
  // Hardcoded licenseId for MVP
  const licenseId = "mock-license-id";
  const students = await getStudentsForInstitute(licenseId);

  return (
    <div className="container-premium" style={{ paddingTop: '8rem', minHeight: '100vh' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 600, color: 'var(--text-1)', marginBottom: '0.5rem' }}>
          Teacher Dashboard
        </h1>
        <p style={{ color: 'var(--text-2)' }}>Manage your students and monitor their academic progress.</p>
      </div>

      <div className="card-premium" style={{ padding: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', color: 'var(--text-1)' }}>
          Enrolled Students ({students.length})
        </h2>
        
        {students.length === 0 ? (
          <p style={{ color: 'var(--text-3)' }}>No students enrolled yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-2)' }}>
                  <th style={{ padding: '1rem' }}>Student Name</th>
                  <th style={{ padding: '1rem' }}>University</th>
                  <th style={{ padding: '1rem' }}>Degree</th>
                  <th style={{ padding: '1rem' }}>Weak Areas</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student: StudentProfile, i: number) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-1)' }}>
                    <td style={{ padding: '1rem' }}>{student.name || 'Anonymous Student'}</td>
                    <td style={{ padding: '1rem' }}>{student.university || 'Not Set'}</td>
                    <td style={{ padding: '1rem' }}>{student.degree || 'Not Set'}</td>
                    <td style={{ padding: '1rem' }}>{student.weak_areas?.join(', ') || 'None'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
