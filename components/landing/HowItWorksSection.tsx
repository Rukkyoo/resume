const steps = [
  {
    number: '01',
    label: 'Upload & Analyze',
    description:
      'Upload your existing résumé as a PDF, DOCX or TXT file, and paste the job description.',
  },
  {
    number: '02',
    label: 'Smart Matching',
    description:
      'The AI scores the match and points out your strengths, gaps and missing keywords. Sign in to see the full results.',
  },
  {
    number: '03',
    label: 'Edit & Download',
    description:
      'Get a tailored résumé and cover letter with a free account. Compare, edit, then download them as PDF or DOCX.',
  },
];


export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-24"
      aria-labelledby="how-it-works-heading"
      style={{ background: 'var(--color-surface-container-low)' }}
    >
      <div className="container-app">
        {/* Header */}
        <div className="text-center mb-16 flex flex-col items-center gap-3">
          <span className="badge badge-muted">How it works</span>
          <h2
            id="how-it-works-heading"
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)', maxWidth: '420px' }}
          >
            Three Simple Steps
          </h2>
          <p className="text-body-lg" style={{ color: 'var(--color-text-muted)', maxWidth: '480px' }}>
            See how your résumé fits a specific job, then adapt it using your own experience.
          </p>
        </div>

        {/* Steps grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div key={step.number} className="card-surface p-8 flex flex-col gap-4">
              <span
                className="text-label-sm"
                style={{ color: 'var(--color-primary)' }}
              >
                Step {step.number}
              </span>
              <h3 className="text-headline-md" style={{ color: 'var(--color-on-surface)' }}>
                {step.label}
              </h3>
              <p className="text-body-md" style={{ color: 'var(--color-text-muted)' }}>
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
