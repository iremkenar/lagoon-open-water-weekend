import { describe, expect, it } from 'vitest';
import { findBlock, parseCssBlocks, readTokensCss } from './css-blocks.test-helper';

const root = findBlock(parseCssBlocks(readTokensCss()), ':root').declarations;

function rem(value: string): number {
  const first = /^clamp\(\s*([^,]+),/.exec(value)?.[1] ?? value;
  const match = /^([\d.]+)rem$/.exec(first.trim());
  if (!match?.[1]) throw new Error(`Not a rem value: ${value}`);
  return Number.parseFloat(match[1]);
}

describe('type tokens', () => {
  it('use Oswald for headings and Roboto for text, each with a generic fallback', () => {
    expect(root['--lg-font-heading']).toMatch(/^'Oswald', .*sans-serif$/);
    expect(root['--lg-font-body']).toMatch(/^'Roboto', .*sans-serif$/);
  });

  it('never set text smaller than 16 px', () => {
    const sizes = Object.entries(root).filter(([name]) => name.startsWith('--lg-text-'));
    expect(sizes.map(([name]) => name)).toContain('--lg-text-base');
    for (const [name, value] of sizes) expect(rem(value), name).toBeGreaterThanOrEqual(1);
  });

  it('keeps the base size at exactly 1rem', () => {
    expect(root['--lg-text-base']).toBe('1rem');
  });
});

describe('spacing tokens', () => {
  it('offer a touch target of at least 44 px', () => {
    expect(rem(root['--lg-space-touch'] ?? '')).toBeGreaterThanOrEqual(2.75);
  });
});
