import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCss } from './tokens/css-blocks.test-helper';

const repoRoot = join(import.meta.dirname, '..', '..', '..');
const imports = [...readCss('fonts.css').matchAll(/@import\s+['"]([^'"]+)['"]/g)].map(
  (m) => m[1] ?? '',
);

function rangeCovers(unicodeRange: string, codePoint: number): boolean {
  return unicodeRange.split(',').some((part) => {
    const [from, to] = part.trim().replace('U+', '').split('-');
    const start = Number.parseInt(from ?? '', 16);
    const end = to ? Number.parseInt(to, 16) : start;
    return codePoint >= start && codePoint <= end;
  });
}

function coveredBy(specifiers: string[], codePoint: number): boolean {
  return specifiers.some((specifier) =>
    [
      ...readFileSync(join(repoRoot, 'node_modules', specifier), 'utf8').matchAll(
        /unicode-range:\s*([^;]+);/g,
      ),
    ].some((m) => rangeCovers(m[1] ?? '', codePoint)),
  );
}

describe('self-hosted fonts', () => {
  it.each([
    ['Ç', 0xc7],
    ['Ö', 0xd6],
    ['Ü', 0xdc],
    ['Ğ', 0x11e],
    ['ğ', 0x11f],
    ['İ', 0x130],
    ['ı', 0x131],
    ['Ş', 0x15e],
    ['ş', 0x15f],
  ])('cover the Turkish letter %s in both families', (_letter, codePoint) => {
    expect(
      coveredBy(
        imports.filter((s) => s.includes('oswald')),
        codePoint,
      ),
    ).toBe(true);
    expect(
      coveredBy(
        imports.filter((s) => s.includes('roboto')),
        codePoint,
      ),
    ).toBe(true);
  });
});
