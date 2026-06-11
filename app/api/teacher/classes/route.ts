import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

/**
 * Helper to generate a unique 6-character alphanumeric access code
 */
function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude similar looking chars like I, 1, O, 0
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * GET /api/teacher/classes
 * List all classes for the authenticated teacher
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;

    // Check if user is a teacher
    const { data: profile, error: profileError } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', userId)
      .single();

    if (profileError || profile?.role !== 'teacher') {
      return NextResponse.json({ error: 'Unauthorized. Only teachers can access this.' }, { status: 403 });
    }

    // Fetch classes
    const { data: classes, error: classesError } = await supabaseAdmin!
      .from('classes')
      .select('*, enrollments:class_enrollments(count)')
      .eq('teacher_id', userId)
      .order('created_at', { ascending: false });

    if (classesError) {
      console.error('[/api/teacher/classes] Fetch error:', classesError);
      return NextResponse.json({ error: 'Failed to fetch classes' }, { status: 500 });
    }

    return NextResponse.json({ classes });
  } catch (error) {
    console.error('[/api/teacher/classes] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/teacher/classes
 * Create a new class
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await resolveRequestUserId(req);
    if (!auth.ok) return auth.response;

    const userId = auth.userId;
    const { name, description } = await req.json();

    if (!name) {
      return NextResponse.json({ error: 'Class name is required' }, { status: 400 });
    }

    // Check if user is a teacher
    const { data: profile, error: profileError } = await supabaseAdmin!
      .from('user_profiles')
      .select('role')
      .eq('user_id', userId)
      .single();

    if (profileError || profile?.role !== 'teacher') {
      return NextResponse.json({ error: 'Unauthorized. Only teachers can create classes.' }, { status: 403 });
    }

    // Generate unique access code
    let accessCode = generateAccessCode();
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      const { data: existing } = await supabaseAdmin!
        .from('classes')
        .select('id')
        .eq('access_code', accessCode)
        .single();
      
      if (!existing) {
        isUnique = true;
      } else {
        accessCode = generateAccessCode();
        attempts++;
      }
    }

    // Create class
    const { data: newClass, error: createError } = await supabaseAdmin!
      .from('classes')
      .insert({
        teacher_id: userId,
        name,
        description,
        access_code: accessCode,
      })
      .select()
      .single();

    if (createError) {
      console.error('[/api/teacher/classes] Create error:', createError);
      return NextResponse.json({ error: 'Failed to create class' }, { status: 500 });
    }

    return NextResponse.json({ class: newClass }, { status: 201 });
  } catch (error) {
    console.error('[/api/teacher/classes] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
