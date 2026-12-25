import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { deleteResume, updateResumeJobDescription } from '@/lib/db/resumes';
import { MAX_AI_TEXT_LENGTH } from '@/lib/resumePayload';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const jobDescription = body?.jobDescription;
    if (typeof jobDescription !== 'string' || jobDescription.length > MAX_AI_TEXT_LENGTH) {
      return NextResponse.json({ error: 'Invalid job description' }, { status: 400 });
    }

    const updated = await updateResumeJobDescription(id, userId, jobDescription);
    if (!updated) {
      return NextResponse.json({ error: 'Résumé not found' }, { status: 404 });
    }
    return NextResponse.json({ data: { id, jobDescription } });
  } catch (error) {
    console.error('Failed to update resume:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!(await deleteResume(id, userId))) {
      return NextResponse.json({ error: 'Résumé not found' }, { status: 404 });
    }
    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error('Failed to delete resume:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
