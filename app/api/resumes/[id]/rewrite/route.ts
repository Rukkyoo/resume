import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { getResumeById, saveTailoredResume, toResumeDetail } from '@/lib/db/resumes';
import { countAiRequest } from '@/lib/rateLimit';
import { rewriteResume } from '@/lib/rewrite';
import { MAX_AI_TEXT_LENGTH } from '@/lib/resumePayload';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const resume = await getResumeById(id, userId);
    if (!resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    const { originalContent = '', jobDescription = '' } = resume;
    if (!originalContent.trim() || !jobDescription.trim()) {
      return NextResponse.json(
        { error: 'This needs both resume text and a job description.' },
        { status: 400 }
      );
    }
    if (originalContent.length > MAX_AI_TEXT_LENGTH || jobDescription.length > MAX_AI_TEXT_LENGTH) {
      return NextResponse.json(
        { error: 'The resume or job description is too long.' },
        { status: 413 }
      );
    }

    const usage = await countAiRequest(request, userId);
    if (usage.blocked) return usage.blocked;

    let tailored;
    try {
      tailored = await rewriteResume(originalContent, jobDescription);
    } catch (error) {
      console.error('Failed to rewrite resume:', error);
      await usage.refund();
      return NextResponse.json(
        { error: 'The AI service could not rewrite the resume. Please try again.' },
        { status: 502 }
      );
    }

    const updated = await saveTailoredResume(id, userId, tailored.content, tailored.changes);
    if (!updated) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }
    return NextResponse.json({ data: toResumeDetail(updated) });
  } catch (error) {
    console.error('Failed to rewrite resume:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
