import type { ReactNode } from 'react';

export interface SiteFooterProps {
  label: string;
  links: readonly { href: string; label: string }[];
  notices: readonly string[];
  sourcesNote?: ReactNode;
  background?: ReactNode;
}

export function SiteFooter({ label, links, notices, sourcesNote, background }: SiteFooterProps) {
  return (
    <footer className="bg-surface-inverse text-fg-inverse relative mt-16 overflow-hidden">
      {background ? (
        <div data-slot="background" aria-hidden="true" className="absolute inset-0">
          {background}
          <div
            data-scrim
            className="bg-surface-inverse absolute inset-0"
            style={{ opacity: 'var(--lg-scrim-opacity)' }}
          />
        </div>
      ) : null}
      <div className="relative mx-auto max-w-5xl px-4 py-8">
        <nav aria-label={label}>
          <ul className="flex flex-wrap gap-x-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-(--lg-space-touch) items-center px-3 font-bold underline underline-offset-4"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {notices.map((notice) => (
          <p key={notice} className="mt-4 px-3">
            {notice}
          </p>
        ))}
        {sourcesNote ? <p className="mt-4 px-3">{sourcesNote}</p> : null}
      </div>
    </footer>
  );
}
