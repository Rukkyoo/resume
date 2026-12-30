const faqs = [
  {
    q: 'Will it get my résumé past an ATS?',
    a: 'Nobody can promise that. Downloads use plain headings, bullets and selectable text, which Applicant Tracking Systems (ATS) can generally read. The match score is an AI estimate, not the score an employer sees.',
  },
  {
    q: 'Does it work for every role?',
    a: 'You can use it with any job description. If your background does not fit the job, expect a low score: the AI is told not to invent experience.',
  },
  {
    q: 'Can I use my existing résumé?',
    a: 'Yes. Upload your existing résumé in PDF, DOCX, or TXT format and ResumeAI will use its text for the analysis and rewrite. Scanned images are not supported.',
  },
  {
    q: 'Do I need an account?',
    a: 'Not for the match score and a preview of the suggestions. A free account adds the full suggestions, keyword checklist, tailored résumé, cover letter, downloads, saved résumés and application tracker. AI requests are limited each day, and the limit is higher when you are signed in.',
  },
  {
    q: 'Can I change what the AI writes?',
    a: 'Yes. You can edit both the tailored résumé and the cover letter in the app before you download them. Always check them first, because the AI can make mistakes.',
  },
  {
    q: 'Can I use the same résumé for several jobs?',
    a: 'Yes. When you are signed in, choose a saved résumé and paste a new job description. Each job gets its own saved result.',
  },
];


export function FaqSection() {
  return (
    <section
      className="py-24"
      aria-labelledby="faq-heading"
      style={{ background: 'var(--color-surface-container-low)' }}
    >
      <div className="container-app">
        <div className="text-center mb-12 flex flex-col items-center gap-3">
          <span className="badge badge-muted">FAQ</span>
          <h2
            id="faq-heading"
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)' }}
          >
            Frequently Asked Questions
          </h2>
        </div>

        <div
          className="flex flex-col gap-3"
          style={{ maxWidth: '720px', margin: '0 auto' }}
        >
          {faqs.map((faq, i) => (
            <details
              key={i}
              className="card-surface group"
              style={{ padding: '0' }}
            >
              <summary
                className="flex items-center justify-between cursor-pointer list-none p-5 font-medium"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '15px',
                  color: 'var(--color-on-surface)',
                }}
              >
                {faq.q}
                <span
                  className="ml-4 shrink-0 text-lg transition-transform group-open:rotate-45"
                  style={{ color: 'var(--color-primary)' }}
                >
                  +
                </span>
              </summary>
              <div
                className="px-5 pb-5 text-body-md"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
