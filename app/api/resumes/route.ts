import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, getSessionUserId } from '@/lib/auth';
import { getResumesByUserId, createResume, toResumeDetail } from '@/lib/db/resumes';
import { parseNewResume } from '@/lib/resumePayload';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resumes = await getResumesByUserId(userId);
    return NextResponse.json({ data: resumes.map(toResumeDetail) });
  } catch (error) {
    console.error('Failed to fetch resumes:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = getSessionUserId(await getServerSession(authOptions));
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = parseNewResume(await request.json().catch(() => null));
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const newResume = await createResume({ ...parsed.data, userId, status: 'analyzed' });
    return NextResponse.json({ data: toResumeDetail(newResume) }, { status: 201 });
  } catch (error) {
    console.error('Failed to create resume:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
