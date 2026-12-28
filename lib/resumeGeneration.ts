import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { getResumeById, ResumeUpdate, toResumeDetail, updateResume } from '@/lib/db/resumes';
import { countAiRequest } from '@/lib/rateLimit';
import { MAX_AI_TEXT_LENGTH } from '@/lib/resumePayload';

// Shared by the routes that generate a document from a saved resume: checks access and limits, then stores the result.
export async function generateForResume(
  request: Request,
  id: string,
  generate: (resumeText: string, jobDescription: string) => Promise<ResumeUpdate>,
  failureMessage: string
): Promise<NextResponse> {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resume = await getResumeById(id, userId);
    if (!resume) {
      return NextResponse.json({ error: 'Résumé not found' }, { status: 404 });
    }

    const { originalContent = '', jobDescription = '' } = resume;
    if (!originalContent.trim() || !jobDescription.trim()) {
      return NextResponse.json(
        { error: 'This needs both résumé text and a job description.' },
        { status: 400 }
      );
    }
    if (originalContent.length > MAX_AI_TEXT_LENGTH || jobDescription.length > MAX_AI_TEXT_LENGTH) {
      return NextResponse.json(
        { error: 'The résumé or job description is too long.' },
        { status: 413 }
      );
    }

    const usage = await countAiRequest(request, userId);
    if (usage.blocked) return usage.blocked;

    let update: ResumeUpdate;
    try {
      update = await generate(originalContent, jobDescription);
    } catch (error) {
      console.error('AI generation failed:', error);
      await usage.refund();
      return NextResponse.json({ error: failureMessage }, { status: 502 });
    }

    const updated = await updateResume(id, userId, update);
    if (!updated) {
      return NextResponse.json({ error: 'Résumé not found' }, { status: 404 });
    }
    return NextResponse.json({ data: toResumeDetail(updated) });
  } catch (error) {
    console.error('Failed to generate for resume:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
