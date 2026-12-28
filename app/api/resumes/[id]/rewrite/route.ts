import { generateForResume } from '@/lib/resumeGeneration';
import { rewriteResume } from '@/lib/rewrite';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return generateForResume(
    request,
    (await params).id,
    async (resumeText, jobDescription) => {
      const { content, changes } = await rewriteResume(resumeText, jobDescription);
      return { tailoredContent: content, tailoredChanges: changes, status: 'tailored' };
    },
    'The AI service could not rewrite the résumé. Please try again.'
  );
}
