import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'inverse';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-subtle text-fg border border-border-strong',
  accent: 'bg-accent text-on-accent border border-button-border',
  inverse: 'bg-surface-inverse text-fg-inverse border border-border-strong',
};

const base =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base leading-tight font-bold whitespace-nowrap';

export interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', className, children }: BadgeProps) {
  return (
    <span className={[base, tones[tone], className].filter(Boolean).join(' ')}>{children}</span>
  );
}
