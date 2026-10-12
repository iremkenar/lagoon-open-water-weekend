import type { ReactNode } from 'react';

export interface HeroProps {
  eyebrow?: string;
  title: string;
  lead?: string;
  compact?: boolean;
  background?: ReactNode;
  children?: ReactNode;
}

export function Hero({ eyebrow, title, lead, compact = false, background, children }: HeroProps) {
  const padding = compact ? 'py-8 sm:py-10' : 'py-12 sm:py-16';
  return (
    <div className="bg-surface-inverse text-fg-inverse relative overflow-hidden">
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
      <div className={`relative mx-auto max-w-5xl px-4 ${padding}`}>
        {eyebrow ? (
          <p className="text-accent-on-dark text-lg font-bold tracking-widest uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-display mt-2 font-bold uppercase">{title}</h1>
        {lead ? <p className="mt-4 max-w-prose text-lg">{lead}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
      <div aria-hidden="true" className="bg-accent h-2" />
    </div>
  );
}
