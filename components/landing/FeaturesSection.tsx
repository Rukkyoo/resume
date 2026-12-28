import { FiTarget } from "react-icons/fi";
import { FaRobot } from "react-icons/fa";
import { FaBoltLightning } from "react-icons/fa6";
import { GiPadlock } from "react-icons/gi";

const features = [
  {
    icon: <FiTarget />,
    title: 'Job Targeting',
    description:
      'Compares the requirements in a job description with the experience in your résumé.',
  },
  {
    icon: <FaBoltLightning />,
    title: 'Match Score',
    description:
      'An AI estimate from 0 to 100 of how well your résumé fits the job. It is a guide, not a guarantee.',
  },
  {
    icon: <FaRobot />,
    title: 'AI Suggestions',
    description:
      'See your strengths, gaps and missing keywords, then get a rewrite and a cover letter to download as PDF or DOCX.',
  },
  {
    icon: <GiPadlock />,
    title: 'Your Data',
    description:
      'Your file is read in your browser. Its text is sent to Google Gemini for analysis, and saved only if you are signed in.',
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
              <span className="text-2xl" role="img" aria-hidden>
                {feature.icon}
              </span>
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
      </div>
    </section>
  );
}
