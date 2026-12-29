import { FiTarget } from "react-icons/fi";
import { MdGppGood } from "react-icons/md";
import { FaBoltLightning } from "react-icons/fa6";
import { GiPadlock } from "react-icons/gi";

const reasons = [
  {
    icon: <FaBoltLightning />,
    title: 'Speed',
    description: 'An analysis or rewrite usually takes less than a minute.',
  },
  {
    icon: <FiTarget />,
    title: 'Focus',
    description: 'See which skills and keywords from the job description your résumé is missing.',
  },
  {
    icon: <GiPadlock />,
    title: 'Control',
    description: 'You can edit every draft. Your saved résumés are visible only in your account, and you can delete them at any time.',
  },
  {
    icon: <MdGppGood />,
    title: 'Honesty',
    description: 'The AI is told to use only your real experience. Always check the result before you send it.',
  },
];

export function WhyChooseSection() {
  return (
    <section
      className="py-24"
      aria-labelledby="why-choose-heading"
      style={{ background: 'var(--color-surface-container-lowest)' }}
    >
      <div className="container-app">
        <div className="text-center mb-16 flex flex-col items-center gap-3">
          <h2
            id="why-choose-heading"
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)' }}
          >
            Why Use It
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {reasons.map((r) => (
            <div key={r.title} className="card-surface p-6 flex flex-col gap-3 text-center items-center">
              <span className="text-3xl" role="img" aria-hidden>
                {r.icon}
              </span>
              <h3
                className="font-semibold"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '16px',
                  color: 'var(--color-on-surface)',
                }}
              >
                {r.title}
              </h3>
              <p className="text-body-md" style={{ color: 'var(--color-text-muted)' }}>
                {r.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
