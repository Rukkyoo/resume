import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { parseApplicationDetails } from '@/lib/applications';
import { deleteResume, ResumeUpdate, updateResume } from '@/lib/db/resumes';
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
    const details = parseApplicationDetails(body);
    if ('error' in details) {
      return NextResponse.json({ error: details.error }, { status: 400 });
    }
    const update: ResumeUpdate = details.data;
    for (const field of ['jobDescription', 'tailoredContent', 'coverLetter'] as const) {
      const value = body?.[field];
      if (value === undefined) continue;
      if (typeof value !== 'string' || value.length > MAX_AI_TEXT_LENGTH) {
        return NextResponse.json({ error: 'The text is missing or too long' }, { status: 400 });
      }
      update[field] = value;
    }
    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    if (!(await updateResume(id, userId, update))) {
      return NextResponse.json({ error: 'Résumé not found' }, { status: 404 });
    }
    return NextResponse.json({ data: { id, ...update } });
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
