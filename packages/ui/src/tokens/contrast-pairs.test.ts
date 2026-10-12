import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from '../contrast';
import { findBlock, parseCssBlocks, readTokensCss } from './css-blocks.test-helper';
import { contrastPairs, iconButtonStates, mapGraphicPairs, requiredRatio } from './contrast-pairs';
import { themeNames, tokenNames, type ThemeName } from './tokens';

const blocks = parseCssBlocks(readTokensCss());

const themeSelectors: Record<ThemeName, string> = {
  light: ":root, [data-theme='light']",
  dark: "[data-theme='dark']",
  'high-contrast': "[data-theme='high-contrast']",
};

function colour(theme: ThemeName, token: string): string {
  const value = findBlock(blocks, themeSelectors[theme]).declarations[token];
  if (!value) throw new Error(`${theme} has no ${token}`);
  return value;
}

describe('token contrast', () => {
  for (const theme of themeNames) {
    describe(theme, () => {
      for (const pair of contrastPairs) {
        const needed = requiredRatio(theme, pair.kind);
        it(`${pair.foreground} on ${pair.background} reaches ${needed}:1 (${pair.kind})`, () => {
          const ratio = contrastRatio(
            colour(theme, pair.foreground),
            colour(theme, pair.background),
          );
          expect(ratio).toBeGreaterThanOrEqual(needed);
        });
      }
    });
  }

  it('lists at least one pair for every foreground token that is used for text', () => {
    const textForegrounds = new Set<string>(
      contrastPairs.filter((p) => p.kind === 'text').map((p) => p.foreground),
    );
    for (const token of [
      '--lg-color-text',
      '--lg-color-text-muted',
      '--lg-color-text-inverse',
      '--lg-color-on-accent',
      '--lg-color-accent-on-dark',
    ]) {
      expect(textForegrounds.has(token), token).toBe(true);
    }
  });
});

describe('manifest coverage', () => {
  it('uses every colour token in at least one pair', () => {
    const used = new Set<string>(contrastPairs.flatMap((p) => [p.foreground, p.background]));
    const unused = tokenNames.filter((token) => !used.has(token));
    expect(unused).toEqual([]);
  });

  it('lists each pair only once', () => {
    const keys = contrastPairs.map((p) => `${p.foreground}|${p.background}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('yellow as text', () => {
  const yellowTextTokens = ['--lg-color-accent', '--lg-color-accent-on-dark'];

  it('is only paired with dark surfaces in every theme', () => {
    const yellowText = contrastPairs.filter(
      (p) => p.kind === 'text' && yellowTextTokens.includes(p.foreground),
    );
    expect(yellowText.length).toBeGreaterThan(0);
    for (const theme of themeNames) {
      for (const pair of yellowText) {
        const luminance = relativeLuminance(colour(theme, pair.background));
        expect(luminance, `${theme}: ${pair.foreground} on ${pair.background}`).toBeLessThan(0.1);
      }
    }
  });

  it('keeps the plain accent fill out of the text pairs', () => {
    const fillAsText = contrastPairs.filter(
      (p) => p.kind === 'text' && p.foreground === '--lg-color-accent',
    );
    expect(fillAsText).toEqual([]);
  });

  it('only pairs the yellow fill with anthracite text', () => {
    const onAccent = contrastPairs.filter((p) => p.background === '--lg-color-accent');
    for (const pair of onAccent) {
      expect(pair.foreground).toBe('--lg-color-on-accent');
    }
  });
});

describe('focus ring', () => {
  const ringPairs = contrastPairs.filter((p) => p.foreground.startsWith('--lg-color-focus-ring'));

  it('has a pair against every surface a focusable element can sit on, with a gap to fills', () => {
    const backgrounds = ringPairs.map((p) => `${p.foreground}|${p.background}`).sort();
    expect(backgrounds).toEqual(
      [
        '--lg-color-focus-ring|--lg-color-surface',
        '--lg-color-focus-ring|--lg-color-surface-subtle',
        '--lg-color-focus-ring-inverse|--lg-color-surface-inverse',
      ].sort(),
    );
  });

  it('is checked as a non-text component at 3:1 or better in every theme', () => {
    for (const pair of ringPairs) expect(pair.kind).toBe('ui');
    for (const theme of themeNames) expect(requiredRatio(theme, 'ui')).toBeGreaterThanOrEqual(3);
  });
});

describe('icon buttons of the theme switch', () => {
  const states = Object.keys(iconButtonStates) as (keyof typeof iconButtonStates)[];

  it('are described in the unpressed, pressed and focused states', () => {
    expect(states).toEqual(['unpressed', 'pressed', 'focused']);
  });

  for (const state of states) {
    for (const theme of themeNames) {
      for (const pair of iconButtonStates[state]) {
        const needed = requiredRatio(theme, pair.kind);
        it(`${state}, ${theme}: ${pair.foreground} on ${pair.background} reaches ${needed}:1`, () => {
          expect(
            contrastRatio(colour(theme, pair.foreground), colour(theme, pair.background)),
          ).toBeGreaterThanOrEqual(needed);
        });
      }
    }
  }

  it('checks the icon and the border when unpressed, the ink and the border when pressed, and the ring when focused', () => {
    const tokens = (state: keyof typeof iconButtonStates) =>
      iconButtonStates[state].map((p) => `${p.foreground}|${p.background}`);
    expect(tokens('unpressed')).toEqual([
      '--lg-color-text|--lg-color-surface',
      '--lg-color-border-strong|--lg-color-surface',
    ]);
    expect(tokens('pressed')).toEqual([
      '--lg-color-on-accent|--lg-color-accent',
      '--lg-color-button-border|--lg-color-surface',
    ]);
    expect(tokens('focused')).toEqual(['--lg-color-focus-ring|--lg-color-surface']);
  });

  it('treats every part as a non-text interface part, held to 7:1 in high contrast', () => {
    for (const state of states) {
      for (const pair of iconButtonStates[state]) expect(pair.kind).toBe('ui');
    }
    expect(requiredRatio('high-contrast', 'ui')).toBe(7);
    expect(requiredRatio('light', 'ui')).toBe(3);
  });
});

describe('map graphics', () => {
  it('are graphics, so they need 3:1 and 7:1 in high contrast', () => {
    expect(mapGraphicPairs.length).toBeGreaterThanOrEqual(4);
    for (const pair of mapGraphicPairs) expect(pair.kind).toBe('ui');
    expect(requiredRatio('light', 'ui')).toBe(3);
    expect(requiredRatio('high-contrast', 'ui')).toBe(7);
  });

  for (const theme of themeNames) {
    for (const pair of mapGraphicPairs) {
      const needed = requiredRatio(theme, pair.kind);
      it(`${theme}: ${pair.foreground} on ${pair.background} reaches ${needed}:1`, () => {
        expect(
          contrastRatio(colour(theme, pair.foreground), colour(theme, pair.background)),
        ).toBeGreaterThanOrEqual(needed);
      });
    }
  }

  it('include white lines and markers on the dark band and its dark outline', () => {
    const keys = mapGraphicPairs.map((p) => `${p.foreground}|${p.background}`);
    expect(keys).toContain('--lg-color-text-inverse|--lg-color-surface-inverse');
  });

  it('are exactly the five pairs of the photo-backed maps and their legends', () => {
    expect(mapGraphicPairs.map((p) => `${p.foreground}|${p.background}`).sort()).toEqual(
      [
        '--lg-color-border-strong|--lg-color-surface',
        '--lg-color-border-strong|--lg-color-surface-subtle',
        '--lg-color-text-inverse|--lg-color-surface-inverse',
        '--lg-color-text|--lg-color-surface',
        '--lg-color-text|--lg-color-surface-subtle',
      ].sort(),
    );
  });

  it('keep the entries for the plain diagram colours', () => {
    const backgrounds = new Set<string>(mapGraphicPairs.map((p) => p.background));
    for (const token of [
      '--lg-color-surface-subtle',
      '--lg-color-surface',
      '--lg-color-surface-inverse',
    ]) {
      expect(backgrounds.has(token), token).toBe(true);
    }
  });

  it('lists each pair only once', () => {
    const keys = mapGraphicPairs.map((p) => `${p.foreground}|${p.background}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
