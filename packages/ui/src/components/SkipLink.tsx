import type { ReactNode } from 'react';

export interface SkipLinkProps {
  targetId?: string;
  children: ReactNode;
}

export function SkipLink({ targetId = 'main-content', children }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:inline-flex focus:min-h-(--lg-space-touch) focus:items-center bg-accent text-on-accent border-button-border rounded-(--lg-radius) border-2 px-4 py-2 font-bold"
    >
      {children}
    </a>
  );
}
