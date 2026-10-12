import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from './contrast';
import { findBlock, parseCssBlocks, readCss, readTokensCss } from './tokens/css-blocks.test-helper';

const tokens = parseCssBlocks(readTokensCss());
const theme = parseCssBlocks(readCss('theme.css'));

const scrimOpacity = Number(findBlock(tokens, ':root').declarations['--lg-scrim-opacity']);
const themeSelectors = {
  light: ":root, [data-theme='light']",
  dark: "[data-theme='dark']",
} as const;

function hex(channels: readonly number[]): string {
  return `#${channels.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

function whitePixelUnderScrim(surfaceInverse: string): string {
  const [r, g, b] = parseHex(surfaceInverse);
  return hex([r, g, b].map((c) => c * scrimOpacity + 255 * (1 - scrimOpacity)));
}

describe('the scrim token', () => {
  it('is at least 80 percent opaque', () => {
    expect(scrimOpacity).toBeGreaterThanOrEqual(0.8);
    expect(scrimOpacity).toBeLessThanOrEqual(1);
  });

  it.each(Object.entries(themeSelectors))(
    'keeps white and yellow text at 4.5:1 or better over a white pixel in the %s theme',
    (_name, selector) => {
      const colours = findBlock(tokens, selector).declarations;
      const worst = whitePixelUnderScrim(colours['--lg-color-surface-inverse'] as string);
      expect(
        contrastRatio(colours['--lg-color-text-inverse'] as string, worst),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(colours['--lg-color-accent-on-dark'] as string, worst),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe('the high-contrast theme and photos', () => {
  const hidden = (selector: string, ...atRules: string[]) =>
    theme.find((b) => b.selector === selector && atRules.every((rule) => b.atRules.includes(rule)));

  it('hides every background photo and its scrim when chosen explicitly, leaving the solid band', () => {
    expect(
      hidden("[data-theme='high-contrast'] [data-slot='background']")?.declarations.display,
    ).toBe('none');
  });

  it('hides them too when the device asks for more contrast and no theme is chosen', () => {
    expect(
      hidden(":root:not([data-theme]) [data-slot='background']", '@media (prefers-contrast: more)')
        ?.declarations.display,
    ).toBe('none');
  });
});
