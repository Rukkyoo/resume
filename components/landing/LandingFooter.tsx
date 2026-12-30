import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { ROUTES } from '@/lib/constants';

export function LandingFooter() {
  return (
    <footer
      style={{
        background: 'var(--color-surface-container-low)',
        borderTop: '1px solid var(--color-border-subtle)',
      }}
    >
      <div className="container-app py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-body-md font-bold" style={{ color: 'var(--color-on-surface)' }}>
          {siteConfig.name}
        </p>
        <ul className="flex flex-wrap justify-center gap-5" role="list">
          <li>
            <Link
              href={ROUTES.privacy}
              className="text-body-md hover:underline"
              style={{ color: 'var(--color-on-surface)' }}
            >
              Privacy
            </Link>
          </li>
          {siteConfig.socials.map((social) => (
            <li key={social.label}>
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-body-md hover:underline"
                style={{ color: 'var(--color-on-surface)' }}
              >
                {social.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
