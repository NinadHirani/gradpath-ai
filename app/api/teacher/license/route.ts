import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const { instituteName, contactEmail, seats } = await req.json();

    if (!instituteName || !contactEmail) {
      return NextResponse.json(
        { error: 'Institute name and contact email are required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('institute_licenses')
      .insert({
        institute_name: instituteName,
        contact_email: contactEmail,
        seats: seats || 30,
        license_type: 'trial'
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating institute license:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error /teacher/license:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
