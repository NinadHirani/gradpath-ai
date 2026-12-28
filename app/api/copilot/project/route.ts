import { resolveRequestUserId } from "@/lib/request-auth";
import { reserveFeatureAttempt } from "@/lib/feature-quota";
import { createRateLimiter } from "@/lib/rate-limiter";
import { NextRequest, NextResponse } from 'next/server';
import { generateProjectForTopic } from '@/lib/project-generator';

export const dynamic = 'force-dynamic';

const limiter = createRateLimiter({ maxRequests: 5, windowMs: 5 * 60 * 1000 });
export async function POST(req: NextRequest) {
    const auth = await resolveRequestUserId(req, { allowAnonymousInDev: false });
    if (!auth.ok) return auth.response;
    const rate = limiter.check(auth.userId);
    if (!rate.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSecs) } });
    try {
        const { topic, subject } = await req.json();

        if (typeof topic !== "string" || !topic.trim() || topic.length > 500 || (subject !== undefined && (typeof subject !== "string" || subject.length > 200))) {
            return NextResponse.json({ error: 'Missing topic' }, { status: 400 });
        }

        const blocked = await reserveFeatureAttempt(auth.userId, "topic_notes_generated");
        if (blocked) return blocked;
        const project = await generateProjectForTopic(topic, subject);

        if (!project) {
            return NextResponse.json({ success: false, error: 'Failed to generate project' }, { status: 500 });
        }

        return NextResponse.json({ success: true, project });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
