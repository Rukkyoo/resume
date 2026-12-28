import { writeCoverLetter } from '@/lib/coverLetter';
import { generateForResume } from '@/lib/resumeGeneration';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return generateForResume(
    request,
    (await params).id,
    async (resumeText, jobDescription) => ({
      coverLetter: await writeCoverLetter(resumeText, jobDescription),
    }),
    'The AI service could not write the cover letter. Please try again.'
  );
}
