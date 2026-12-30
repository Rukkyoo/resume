import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { parseApplicationDetails } from '@/lib/applications';
import { createResume, toResumeDetail } from '@/lib/db/resumes';

export const dynamic = 'force-dynamic';

// Adds a job to the tracker without a resume. It is stored with the analyses, which hold the same job details.
export async function POST(request: Request) {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = parseApplicationDetails(await request.json().catch(() => null));
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const title = parsed.data.jobTitle || parsed.data.company;
    if (!title) {
      return NextResponse.json({ error: 'Please enter a job title or company' }, { status: 400 });
    }

    const created = await createResume({ ...parsed.data, title, userId, status: 'draft' });
    return NextResponse.json({ data: toResumeDetail(created) }, { status: 201 });
  } catch (error) {
    console.error('Failed to add application:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
