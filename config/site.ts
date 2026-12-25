export const siteConfig = {
  name: 'ResumeAI',
  tagline: 'Tailor Your Resume for Every Job in Seconds',
  description:
    'AI-powered resume optimization that analyzes job descriptions, highlights your relevant skills with surgical precision, and generates tailored resumes in seconds.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'https://resumeai.app',
  ogImage: '/og.png',
  socials: [
    { label: 'GitHub', href: 'https://github.com/rukkyoo' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/michael-omonedo' },
    { label: 'Twitter', href: 'https://twitter.com/rukkyoo' },
  ],
} as const;

export type SiteConfig = typeof siteConfig;
