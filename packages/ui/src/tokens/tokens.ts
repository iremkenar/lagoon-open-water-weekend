export const themeNames = ['light', 'dark', 'high-contrast'] as const;
export type ThemeName = (typeof themeNames)[number];

export const tokenNames = [
  '--lg-color-surface',
  '--lg-color-surface-subtle',
  '--lg-color-surface-inverse',
  '--lg-color-text',
  '--lg-color-text-muted',
  '--lg-color-text-inverse',
  '--lg-color-accent',
  '--lg-color-on-accent',
  '--lg-color-accent-on-dark',
  '--lg-color-border-strong',
  '--lg-color-button-border',
  '--lg-color-focus-ring',
  '--lg-color-focus-ring-inverse',
] as const;
export type TokenName = (typeof tokenNames)[number];
