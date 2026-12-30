import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What ResumeAI and its Chrome extension do with your resume and job details.',
};

const LAST_UPDATED = '30 December 2026';
const CONTACT_URL = 'https://github.com/Rukkyoo/resume/issues';

// Set this to true only once billing is enabled for the Gemini API key, because Google's data terms then change.
const USES_PAID_GEMINI: boolean = false;

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-headline-md">{title}</h2>
      {children}
    </section>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
      {children}
    </a>
  );
}

export default function PrivacyPage() {
  return (
    <div style={{ background: 'var(--color-surface-container-low)' }}>
      <article
        className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-16 text-body-md [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6"
        style={{ color: 'var(--color-on-surface)' }}
      >
        <header className="flex flex-col gap-3">
          <h1 className="text-display-lg">Privacy Policy</h1>
          <p>Last updated: {LAST_UPDATED}</p>
          <p>
            This policy covers the ResumeAI website and the ResumeAI Chrome extension. ResumeAI is a personal
            project by Michael Omonedo.
          </p>
        </header>

        <Section title="What we collect and why">
          <ul>
            <li>
              <strong>Your résumé and job description.</strong> Your file is read in your browser, and the file itself
              is not uploaded. Its text and the job description are sent to our server to create your analysis,
              tailored résumé and cover letter.
            </li>
            <li>
              <strong>Saved results.</strong> If you are signed in, we store your résumé text, job descriptions, results
              and application details, such as status, job link and notes. If you are not signed in, we do not store them.
            </li>
            <li>
              <strong>Your Google account details.</strong> When you sign in, Google gives us your name, email address,
              profile picture and account ID. They are kept in an encrypted sign-in cookie in your browser. We store the
              account ID with your saved results so that only you can see them.
            </li>
            <li>
              <strong>Usage counts.</strong> We count AI requests each day to enforce the limits. For guests, we store a
              scrambled code made from your IP address instead of the address itself. Counts are deleted within about two
              days.
            </li>
          </ul>
          <p>We do not sell your data, show ads, or use advertising or analytics trackers.</p>
        </Section>

        <Section title="Who processes your data">
          <ul>
            <li>
              <strong>Google Gemini</strong> receives your résumé text and job description to generate results.{' '}
              {USES_PAID_GEMINI ? (
                <>
                  We use Google&apos;s paid service, under which Google does not use this text to improve its products.
                </>
              ) : (
                <>
                  We currently use Google&apos;s free service. Under its terms, Google may use this text to improve its
                  products, and human reviewers may read it. Do not include confidential information, and consider removing
                  details such as your address and phone number first.
                </>
              )}{' '}
              See the <ExternalLink href="https://ai.google.dev/gemini-api/terms">Gemini API terms</ExternalLink>.
            </li>
            <li>
              <strong>MongoDB Atlas</strong> stores saved results and usage counts.
            </li>
            <li>
              <strong>Vercel</strong> hosts the website and may keep technical logs, including IP addresses.
            </li>
            <li>
              <strong>Google</strong> handles sign-in.
            </li>
          </ul>
        </Section>

        <Section title="The Chrome extension">
          <ul>
            <li>
              It can read a page only after you click its icon there. It takes the text you selected when you click
              &quot;Use selected text&quot;, and the page address when you do that or paste a job description.
            </li>
            <li>
              The job description, job link and résumé you add are kept in your browser until you start the analysis, for
              up to 30 minutes. They go to the ResumeAI website when you click &quot;Continue to ResumeAI&quot;.
            </li>
            <li>Unfinished text is kept until you close the browser.</li>
            <li>
              If you tick &quot;Remember my résumé on this computer&quot;, the file stays in the extension&apos;s storage
              until you remove it or uninstall the extension.
            </li>
            <li>It does not record your browsing history.</li>
          </ul>
          {USES_PAID_GEMINI && (
            <p>
              The use of information received from the extension follows the{' '}
              <ExternalLink href="https://developer.chrome.com/docs/webstore/program-policies/limited-use">
                Chrome Web Store User Data Policy
              </ExternalLink>
              , including the Limited Use requirements.
            </p>
          )}
        </Section>

        <Section title="Keeping and deleting your data">
          <p>
            Saved results are kept until you delete them. Deleting a résumé, or a job on the Applications tab, removes it
            from our database, along with its analysis and cover letter. Signing out removes the sign-in cookie.
          </p>
        </Section>

        <Section title="Questions">
          <p>
            Ask a question through <ExternalLink href={CONTACT_URL}>GitHub issues</ExternalLink>. Issues are public, so
            please leave out personal information. If this policy changes, we will update this page and its date.
          </p>
        </Section>
      </article>
    </div>
  );
}
