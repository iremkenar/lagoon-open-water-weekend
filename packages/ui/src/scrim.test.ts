import { describe, expect, it } from 'vitest';
import { findBlock, parseCssBlocks, readCss, readTokensCss } from './tokens/css-blocks.test-helper';

const tokens = parseCssBlocks(readTokensCss());
const theme = parseCssBlocks(readCss('theme.css'));

const scrimOpacity = Number(findBlock(tokens, ':root').declarations['--lg-scrim-opacity']);
describe('the scrim token', () => {
  it('is 60 percent opaque', () => {
    expect(scrimOpacity).toBe(0.6);
  });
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
