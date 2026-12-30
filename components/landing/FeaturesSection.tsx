import {
  Briefcase,
  Download,
  FileStack,
  GitCompare,
  ListChecks,
  Lock,
  Mail,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';

const features = [
  {
    icon: Target,
    title: 'Match Score',
    description:
      'An AI estimate from 0 to 100 of how well your résumé fits the job. It is a guide, not a guarantee.',
  },
  {
    icon: Sparkles,
    title: 'AI Suggestions',
    description:
      'See your strengths, your gaps and what to improve for this job. Guests see a preview.',
  },
  {
    icon: ListChecks,
    title: 'Keyword Checklist',
    description:
      'See which key terms from the job description are in your résumé and which are missing.',
    needsAccount: true,
  },
  {
    icon: Wand2,
    title: 'Tailored Résumé',
    description:
      'Get your résumé rewritten for the job. The AI is told to use only your own experience.',
    needsAccount: true,
  },
  {
    icon: GitCompare,
    title: 'Compare and Edit',
    description:
      'See removed and new wording highlighted side by side, then edit with a live preview.',
    needsAccount: true,
  },
  {
    icon: Mail,
    title: 'Cover Letter',
    description:
      'Get a cover letter for the job, based on your résumé, that you can edit and copy.',
    needsAccount: true,
  },
  {
    icon: Download,
    title: 'PDF and Word Downloads',
    description:
      'Download your tailored résumé and cover letter as PDF or DOCX files.',
    needsAccount: true,
  },
  {
    icon: FileStack,
    title: 'Saved Résumés',
    description:
      'Come back to earlier results, or tailor a saved résumé to another job without uploading it again.',
    needsAccount: true,
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description:
      'Keep the status, job link, date applied and notes for every job in one place.',
    needsAccount: true,
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="py-24"
      aria-labelledby="features-heading"
      style={{ background: 'var(--color-surface-container-lowest)' }}
    >
      <div className="container-app">
        {/* Header */}
        <div className="text-center mb-16 flex flex-col items-center gap-3">
          <span className="badge badge-muted">Features</span>
          <h2
            id="features-heading"
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)', maxWidth: '400px' }}
          >
            Everything You Need to Land the Role
          </h2>
        </div>

        {/* Features grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div key={feature.title} className="card-surface p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <feature.icon className="w-6 h-6" aria-hidden />
                {feature.needsAccount && <span className="badge badge-success">Free account</span>}
              </div>
              <h3
                className="font-semibold"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '16px',
                  color: 'var(--color-on-surface)',
                }}
              >
                {feature.title}
              </h3>
              <p className="text-body-md" style={{ color: 'var(--color-text-muted)' }}>
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        <p
          className="mt-10 mx-auto flex items-start justify-center gap-2 text-body-md"
          style={{ color: 'var(--color-text-muted)', maxWidth: '640px' }}
        >
          <Lock className="w-4 h-4 mt-1 shrink-0" aria-hidden />
          <span>
            Your file is read in your browser. Its text is sent to Google Gemini for analysis, and saved
            only if you are signed in.
          </span>
        </p>
      </div>
    </section>
  );
}
