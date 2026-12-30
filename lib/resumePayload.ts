import { parseApplicationDetails } from '@/lib/applications';
import { parseKeywords } from '@/lib/keywords';
import type { ResumeDocument, ResumeRecommendation } from '@/models/Resume';

export const MAX_RESUME_TEXT_LENGTH = 200_000;
// Longest resume or job description sent to the AI: far beyond any real one (about 10 pages).
export const MAX_AI_TEXT_LENGTH = 30_000;

type NewResume = Pick<
  ResumeDocument,
  'title' | 'fileName' | 'originalContent' | 'jobDescription' | 'atsScore' | 'analysis' | 'recommendations' | 'keywords' | 'company' | 'jobTitle' | 'jobUrl'
>;

const RECOMMENDATION_TYPES = ['strength', 'improvement', 'keyword'];

function isRecommendation(value: unknown): value is ResumeRecommendation {
  if (!value || typeof value !== 'object') return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    typeof rec.category === 'string' &&
    typeof rec.text === 'string' &&
    RECOMMENDATION_TYPES.includes(rec.type as string)
  );
}

// Validates the body of POST /api/resumes and keeps only the known fields.
export function parseNewResume(body: unknown): { data: NewResume } | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Invalid request body' };
  const { title, fileName, resumeContent, jobDescription, score, aiAnalysis, aiRecommendations, keywords } =
    body as Record<string, unknown>;

  if (typeof title !== 'string' || !title.trim()) return { error: 'Title is required' };

  const texts = [title, fileName, resumeContent, jobDescription, aiAnalysis];
  if (!texts.every((t) => typeof t === 'string')) return { error: 'Missing résumé details' };
  if (texts.some((t) => (t as string).length > MAX_RESUME_TEXT_LENGTH)) {
    return { error: 'Résumé or job description is too long to save' };
  }

  if (typeof score !== 'number' || !(score >= 0 && score <= 100)) {
    return { error: 'Score must be between 0 and 100' };
  }
  if (
    !Array.isArray(aiRecommendations) ||
    aiRecommendations.length > 100 ||
    !aiRecommendations.every(isRecommendation)
  ) {
    return { error: 'Invalid recommendations' };
  }

  const { company, jobTitle, jobUrl } = body as Record<string, unknown>;
  const job = parseApplicationDetails({ company, jobTitle, jobUrl });
  if ('error' in job) return job;

  return {
    data: {
      ...job.data,
      title: title.trim(),
      fileName: fileName as string,
      originalContent: resumeContent as string,
      jobDescription: jobDescription as string,
      atsScore: score,
      analysis: aiAnalysis as string,
      keywords: parseKeywords(keywords),
      recommendations: aiRecommendations.map(({ id, category, text, type }) => ({ id, category, text, type })),
    },
  };
}
