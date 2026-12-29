
export function DemoSection() {
  return (
    <section
      id="demo"
      className="py-24"
      aria-labelledby="demo-heading"
      style={{ background: 'var(--color-surface-container-low)' }}
    >
      <div className="container-app">
        <div className="text-center mb-12 flex flex-col items-center gap-3">
          <span className="badge badge-muted">Example</span>
          <h2
            id="demo-heading"
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)', maxWidth: '420px' }}
          >
            What You Get Back
          </h2>
          <p className="text-body-lg" style={{ color: 'var(--color-text-muted)', maxWidth: '480px' }}>
            A made-up example of the feedback. To try it with your own résumé, use the form at the
            top of the home page.
          </p>
        </div>

        {/* Demo panel */}
        <div
          className="card-surface p-8 grid md:grid-cols-2 gap-8 items-start"
          style={{ maxWidth: '880px', margin: '0 auto' }}
        >
          {/* Left: Job description */}
          <div className="flex flex-col gap-3">
            <label
              htmlFor="demo-jd"
              className="text-label-sm"
              style={{ color: 'var(--color-on-surface-variant)' }}
            >
              Job description
            </label>
            <textarea
              id="demo-jd"
              className="input-field"
              rows={8}
              readOnly
              defaultValue="Frontend developer. You will build accessible pages with React and TypeScript, write tests with Jest, and work closely with designers."
              style={{ resize: 'none' }}
            />
          </div>

          {/* Right: AI output preview */}
          <div className="flex flex-col gap-3">
            <span
              className="text-label-sm"
              style={{ color: 'var(--color-on-surface-variant)' }}
            >
              Example feedback
            </span>
            <div
              className="rounded-xl p-4 flex flex-col gap-3 min-h-[200px]"
              style={{
                background: 'var(--color-surface-container)',
                border: 'var(--border-ghost)',
              }}
            >
              <ul className="flex flex-col gap-2 text-body-md" style={{ color: 'var(--color-on-surface)' }}>
                <li><strong>Strength:</strong> three years of React and TypeScript.</li>
                <li><strong>Improve:</strong> say how many people used the pages you built.</li>
                <li><strong>Keywords found:</strong> React, TypeScript.</li>
                <li><strong>Keywords missing:</strong> Jest, accessibility.</li>
              </ul>
              <div className="mt-2 flex gap-2">
                <span className="badge badge-success">Match score: 68%</span>
              </div>
            </div>
          </div>

          {/* Bottom: before and after */}
          <div className="md:col-span-2 flex flex-col gap-3">
            <span className="text-label-sm" style={{ color: 'var(--color-on-surface-variant)' }}>
              Example rewrite, with a free account
            </span>
            <div className="grid md:grid-cols-2 gap-4 text-body-md" style={{ color: 'var(--color-on-surface)' }}>
              <div className="rounded-xl p-4" style={{ background: 'var(--color-surface-container)', border: 'var(--border-ghost)' }}>
                <strong className="block mb-1">Before</strong>
                <mark className="rounded-sm bg-[#e63946]/15 text-inherit line-through decoration-[#e63946]/60">
                  I was responsible for making
                </mark>{' '}
                shop pages with React and TypeScript.
              </div>
              <div className="rounded-xl p-4" style={{ background: 'var(--color-surface-container)', border: 'var(--border-ghost)' }}>
                <strong className="block mb-1">After</strong>
                <mark className="rounded-sm bg-[#a8dadc]/70 text-inherit underline decoration-[#1d3557]/50 underline-offset-2">
                  Built
                </mark>{' '}
                shop pages with React and TypeScript.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
