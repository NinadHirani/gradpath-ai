import { NextRequest, NextResponse } from 'next/server';
import { resolveRequestUserId } from '@/lib/request-auth';
export async function POST(req: NextRequest) {
  const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
  if (!auth.ok) return auth.response;
  return NextResponse.json({ success: false, error: 'Credit mutation retired. Feature routes reserve attempts server-side.' }, { status: 410 });
}
