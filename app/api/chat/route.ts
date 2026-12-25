import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { countAiRequest } from '@/lib/rateLimit';
import { MAX_AI_TEXT_LENGTH } from '@/lib/resumePayload';
import { analyzeCVAndJob } from '@/lib/chat';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isUserLoggedIn = !!session?.user;
    const body = await req.json();
    const cvText = body.cvData?.content || body.cvText || '';
    const jobDescription = body.jobData?.description || body.jobDescription || '';

    if (
      typeof cvText !== 'string' ||
      typeof jobDescription !== 'string' ||
      !cvText.trim() ||
      !jobDescription.trim()
    ) {
      return NextResponse.json(
        { error: 'Please provide both a résumé and a job description.' },
        { status: 400 }
      );
    }

    console.log('[API /api/chat] 🤖 Calling analyzeCVAndJob...');
    if (cvText.length > MAX_AI_TEXT_LENGTH || jobDescription.length > MAX_AI_TEXT_LENGTH) {
      return NextResponse.json(
        { error: 'The résumé or job description is too long.' },
        { status: 413 }
      );
    }

    const usage = await countAiRequest(req, getSessionUserId(session));
    if (usage.blocked) return usage.blocked;

    try {
      return NextResponse.json(await analyzeCVAndJob(cvText, jobDescription, isUserLoggedIn));
    } catch (error) {
      await usage.refund();
      throw error;
    }
  } catch (error: any) {
    console.error('[API /api/chat] Exception in /api/chat route:', error?.stack || error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
