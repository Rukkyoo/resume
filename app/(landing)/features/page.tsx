import type { Metadata } from 'next';
import { FeaturesSection } from '@/components/landing/FeaturesSection';

export const metadata: Metadata = {
  title: 'Features',
  description: 'See what ResumeAI does: match scores, keyword checklists, tailored resumes and cover letters for a specific job.',
};

export default function FeaturesPage() {
  return (
    <div className="py-24">
      <FeaturesSection />
    </div>
  );
}
