import type { Metadata } from 'next';
import { LandingHero } from '@/components/landing/LandingHero';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { FeaturesSection } from '@/components/landing/FeaturesSection';
import { DemoSection } from '@/components/landing/DemoSection';
import { WhyChooseSection } from '@/components/landing/WhyChooseSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { CtaSection } from '@/components/landing/CtaSection';

export const metadata: Metadata = {
  title: 'ResumeAI — Tailor Your Résumé for Every Job in Seconds',
  description:
    'Compare your resume with a job description, see what is missing, and get a tailored resume and cover letter based on your own experience.',
};

export default function LandingPage() {
  return (
    <>
      <LandingHero />
      <HowItWorksSection />
      <FeaturesSection />
      <DemoSection />
      <WhyChooseSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}
