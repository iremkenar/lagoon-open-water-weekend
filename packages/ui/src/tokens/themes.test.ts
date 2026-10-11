import { describe, expect, it } from 'vitest';
import { findBlock, parseCssBlocks, readTokensCss } from './css-blocks.test-helper';
import { themeNames, tokenNames } from './tokens';

const blocks = parseCssBlocks(readTokensCss());

const themeSelectors: Record<(typeof themeNames)[number], string> = {
  light: ":root, [data-theme='light']",
  dark: "[data-theme='dark']",
  'high-contrast': "[data-theme='high-contrast']",
};

describe('theme definitions', () => {
  for (const theme of themeNames) {
    it(`${theme} defines every colour token as a hex value`, () => {
      const { declarations } = findBlock(blocks, themeSelectors[theme]);
      for (const name of tokenNames) {
        expect(declarations[name], `${theme}: ${name}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    });

    it(`${theme} declares a color-scheme`, () => {
      const { declarations } = findBlock(blocks, themeSelectors[theme]);
      expect(declarations['color-scheme']).toMatch(/^(light|dark)$/);
    });
  }

  it('does not define tokens that the manifest does not list', () => {
    for (const theme of themeNames) {
      const { declarations } = findBlock(blocks, themeSelectors[theme]);
      const defined = Object.keys(declarations).filter((n) => n.startsWith('--lg-color-'));
      expect([...defined].sort()).toEqual([...tokenNames].sort());
    }
  });

  it('uses the same values for system dark as for the dark theme', () => {
    const system = findBlock(
      blocks,
      ':root:not([data-theme])',
      '@media (prefers-color-scheme: dark)',
    );
    expect(system.declarations).toEqual(findBlock(blocks, themeSelectors.dark).declarations);
  });

  it('uses the same values for system high contrast as for the high-contrast theme', () => {
    const system = findBlock(blocks, ':root:not([data-theme])', '@media (prefers-contrast: more)');
    expect(system.declarations).toEqual(
      findBlock(blocks, themeSelectors['high-contrast']).declarations,
    );
  });

  it('lets system high contrast win over system dark by coming later in the file', () => {
    const css = readTokensCss();
    expect(css.indexOf('prefers-contrast: more')).toBeGreaterThan(
      css.indexOf('prefers-color-scheme: dark'),
    );
  });

  it('keeps the brand colours from the design direction in the light theme', () => {
    const { declarations } = findBlock(blocks, themeSelectors.light);
    expect(declarations['--lg-color-surface-inverse']?.toUpperCase()).toBe('#1C1F23');
    expect(declarations['--lg-color-accent']?.toUpperCase()).toBe('#F2B705');
  });
});
