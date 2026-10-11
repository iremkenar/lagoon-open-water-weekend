export type WaveTone = 'surface' | 'surface-subtle' | 'surface-inverse';

const tones: Record<WaveTone, string> = {
  surface: 'text-surface',
  'surface-subtle': 'text-surface-subtle',
  'surface-inverse': 'text-surface-inverse',
};

export interface WaveDividerProps {
  tone: WaveTone;
  flip?: boolean;
}

export function WaveDivider({ tone, flip = false }: WaveDividerProps) {
  const classes = ['block h-8 w-full', tones[tone], flip ? 'rotate-180' : ''].filter(Boolean);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      className={classes.join(' ')}
    >
      <path d="M0 24 C 240 48, 480 0, 720 24 S 1200 48, 1440 24 V48 H0 Z" fill="currentColor" />
    </svg>
  );
}
