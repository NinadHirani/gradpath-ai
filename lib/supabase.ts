import { createBrowserClient } from '@supabase/ssr';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

function isValidHttpUrl(str?: string): boolean {
  if (!str || str.startsWith('[') || str.includes(' ')) return false;
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Get Supabase URL and keys from environment
const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  isValidHttpUrl(rawUrl) &&
  rawKey &&
  !rawKey.startsWith('[')
);

// Fallback to placeholder URL and key so Next.js build-time static evaluation and page data collection never throws
const supabaseUrl = isValidHttpUrl(rawUrl) ? rawUrl! : 'https://placeholder.supabase.co';
const supabaseAnonKey = (rawKey && !rawKey.startsWith('[')) ? rawKey : 'placeholder-anon-key';

// Supabase client for browser
export const supabase = createBrowserClient(
  supabaseUrl,
  supabaseAnonKey
);

export const getSupabaseClient = () => supabase;

export async function getCurrentUser() {
  if (!isSupabaseConfigured) return null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}


// Supabase admin client for server-side operations (service role key)
export const supabaseAdmin = (
  isValidHttpUrl(rawUrl) &&
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.startsWith('[')
) ? createClient(
    rawUrl!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
  : null;

// Database table types
export interface UserProfile {
  id: string;
  user_id: string;
  email?: string;
  role: 'student' | 'teacher' | 'recruiter' | 'admin';
  subscription_tier: 'free' | 'pro' | 'institute';
  onboarding_complete: boolean;
  weak_topics: string[];
  strong_topics: string[];
  repeated_questions: string[];
  learning_patterns: Record<string, unknown>;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserInteraction {
  id: string;
  user_id: string;
  message: string;
  response: string;
  topics_detected: string[];
  confidence_level: string;
  created_at: string;
}

export interface PYQ {
  id: string;
  subject: string;
  unit: string;
  topic: string;
  question_text: string;
  question_type: string;
  marks: number;
  year: number;
  semester: number;
  university: string;
  created_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  file_name: string;
  storage_path?: string;
  file_size?: number;
  mime_type?: string;
  type?: string;
  content: string;
  chunk_count: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ContextPreset {
  id: string;
  university_code: string;
  university_name: string;
  subjects: Record<string, string[]>;
  semesters: number[];
}

// Helper function to check Supabase connection
export async function checkSupabaseConnection(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { error } = await supabase.from('pg_catalog.pg_tables').select('*').limit(1);
    return !error || error.code !== 'PGRST116';
  } catch {
    return false;
  }
}

