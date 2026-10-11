import { describe, expect, it } from 'vitest';
import { findBlock, parseCssBlocks, readCss } from './tokens/css-blocks.test-helper';
import { tokenNames } from './tokens/tokens';

const blocks = parseCssBlocks(readCss('theme.css'));
const themeBlock = blocks.find((b) => b.selector === '@theme inline');
const resetBlock = blocks.find((b) => b.selector === '@theme');
const base = (selector: string) => findBlock(blocks, selector, '@layer base').declarations;

const utilityName: Record<string, string> = {
  '--lg-color-surface': 'surface',
  '--lg-color-surface-subtle': 'surface-subtle',
  '--lg-color-surface-inverse': 'surface-inverse',
  '--lg-color-text': 'fg',
  '--lg-color-text-muted': 'fg-muted',
  '--lg-color-text-inverse': 'fg-inverse',
  '--lg-color-accent': 'accent',
  '--lg-color-on-accent': 'on-accent',
  '--lg-color-accent-on-dark': 'accent-on-dark',
  '--lg-color-border-strong': 'border-strong',
  '--lg-color-button-border': 'button-border',
  '--lg-color-focus-ring': 'focus-ring',
  '--lg-color-focus-ring-inverse': 'focus-ring-inverse',
};

describe('Tailwind theme mapping', () => {
  it('exposes every colour token as a Tailwind colour that follows the active theme', () => {
    expect(themeBlock).toBeDefined();
    for (const token of tokenNames) {
      expect(themeBlock?.declarations[`--color-${utilityName[token]}`], token).toBe(
        `var(${token})`,
      );
    }
  });

  it('exposes the heading and body fonts', () => {
    expect(themeBlock?.declarations['--font-heading']).toBe('var(--lg-font-heading)');
    expect(themeBlock?.declarations['--font-body']).toBe('var(--lg-font-body)');
  });
});

describe('Tailwind defaults', () => {
  it('removes the default colour palette so only tokens can be used as colours', () => {
    expect(resetBlock?.declarations['--color-*']).toBe('initial');
  });

  it('replaces the default text sizes with the type tokens', () => {
    expect(resetBlock?.declarations['--text-*']).toBe('initial');
    expect(themeBlock?.declarations).toMatchObject({
      '--text-base': 'var(--lg-text-base)',
      '--text-lg': 'var(--lg-text-lg)',
      '--text-xl': 'var(--lg-text-xl)',
      '--text-display': 'var(--lg-text-display)',
    });
  });
});

describe('base styles', () => {
  it('draw the page from the surface and text tokens at the base size', () => {
    expect(base('body')).toMatchObject({
      'background-color': 'var(--lg-color-surface)',
      color: 'var(--lg-color-text)',
      'font-family': 'var(--lg-font-body)',
      'font-size': 'var(--lg-text-base)',
    });
  });

  it('set every heading in the heading font at weight 700', () => {
    expect(base('h1, h2, h3, h4')).toMatchObject({
      'font-family': 'var(--lg-font-heading)',
      'font-weight': '700',
    });
  });

  it('draw a focus ring with the ring token and a gap of at least 2 px', () => {
    const declarations = base(':focus-visible');
    expect(declarations.outline).toBe('2px solid var(--lg-color-focus-ring)');
    expect(Number.parseFloat(declarations['outline-offset'] ?? '0')).toBeGreaterThanOrEqual(2);
  });

  it('switch to the inverse ring on inverse surfaces', () => {
    expect(base(':where(.bg-surface-inverse) :focus-visible')['outline-color']).toBe(
      'var(--lg-color-focus-ring-inverse)',
    );
  });
});

describe('reduced motion', () => {
  const reduced = findBlock(
    blocks,
    '*, *::before, *::after',
    '@media (prefers-reduced-motion: reduce)',
  );

  it('removes animations, transitions and smooth scrolling', () => {
    expect(reduced.declarations['animation-duration']).toMatch(/^0\.01ms/);
    expect(reduced.declarations['transition-duration']).toMatch(/^0\.01ms/);
    expect(reduced.declarations['scroll-behavior']).toMatch(/^auto/);
  });
});
