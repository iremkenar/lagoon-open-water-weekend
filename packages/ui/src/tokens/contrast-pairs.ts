import type { ThemeName, TokenName } from './tokens';

export type PairKind = 'text' | 'ui';

export interface ContrastPair {
  foreground: TokenName;
  background: TokenName;
  kind: PairKind;
}

export const contrastPairs: readonly ContrastPair[] = [
  { foreground: '--lg-color-text', background: '--lg-color-surface', kind: 'text' },
  { foreground: '--lg-color-text', background: '--lg-color-surface-subtle', kind: 'text' },
  { foreground: '--lg-color-text-muted', background: '--lg-color-surface', kind: 'text' },
  { foreground: '--lg-color-text-muted', background: '--lg-color-surface-subtle', kind: 'text' },
  { foreground: '--lg-color-text-inverse', background: '--lg-color-surface-inverse', kind: 'text' },
  {
    foreground: '--lg-color-accent-on-dark',
    background: '--lg-color-surface-inverse',
    kind: 'text',
  },
  { foreground: '--lg-color-on-accent', background: '--lg-color-accent', kind: 'text' },
  { foreground: '--lg-color-border-strong', background: '--lg-color-surface', kind: 'ui' },
  { foreground: '--lg-color-border-strong', background: '--lg-color-surface-subtle', kind: 'ui' },
  { foreground: '--lg-color-button-border', background: '--lg-color-surface', kind: 'ui' },
  { foreground: '--lg-color-button-border', background: '--lg-color-surface-subtle', kind: 'ui' },
  { foreground: '--lg-color-focus-ring', background: '--lg-color-surface', kind: 'ui' },
  { foreground: '--lg-color-focus-ring', background: '--lg-color-surface-subtle', kind: 'ui' },
  {
    foreground: '--lg-color-focus-ring-inverse',
    background: '--lg-color-surface-inverse',
    kind: 'ui',
  },
];

export const mapGraphicPairs: readonly ContrastPair[] = [
  { foreground: '--lg-color-text-inverse', background: '--lg-color-surface-inverse', kind: 'ui' },
  { foreground: '--lg-color-text', background: '--lg-color-surface-subtle', kind: 'ui' },
  { foreground: '--lg-color-text', background: '--lg-color-surface', kind: 'ui' },
  { foreground: '--lg-color-border-strong', background: '--lg-color-surface-subtle', kind: 'ui' },
  { foreground: '--lg-color-border-strong', background: '--lg-color-surface', kind: 'ui' },
];

export function requiredRatio(theme: ThemeName, kind: PairKind): number {
  if (theme === 'high-contrast') return 7;
  return kind === 'text' ? 4.5 : 3;
}

export type IconButtonState = 'unpressed' | 'pressed' | 'focused';

export const iconButtonStates: Record<IconButtonState, readonly ContrastPair[]> = {
  unpressed: [
    { foreground: '--lg-color-text', background: '--lg-color-surface', kind: 'ui' },
    { foreground: '--lg-color-border-strong', background: '--lg-color-surface', kind: 'ui' },
  ],
  pressed: [
    { foreground: '--lg-color-on-accent', background: '--lg-color-accent', kind: 'ui' },
    { foreground: '--lg-color-button-border', background: '--lg-color-surface', kind: 'ui' },
  ],
  focused: [{ foreground: '--lg-color-focus-ring', background: '--lg-color-surface', kind: 'ui' }],
};
