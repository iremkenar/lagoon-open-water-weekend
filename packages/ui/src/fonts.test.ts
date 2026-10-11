import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCss } from './tokens/css-blocks.test-helper';

const repoRoot = join(import.meta.dirname, '..', '..', '..');
const fontsCss = readCss('fonts.css');
const imports = [...fontsCss.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '');

const expectedImports = [
  '@fontsource/oswald/latin-700.css',
  '@fontsource/oswald/latin-ext-700.css',
  '@fontsource/roboto/latin-400.css',
  '@fontsource/roboto/latin-ext-400.css',
  '@fontsource/roboto/latin-700.css',
  '@fontsource/roboto/latin-ext-700.css',
];

function resolveImport(specifier: string): string {
  return join(repoRoot, 'node_modules', specifier);
}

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
    [...readFileSync(resolveImport(specifier), 'utf8').matchAll(/unicode-range:\s*([^;]+);/g)].some(
      (m) => rangeCovers(m[1] ?? '', codePoint),
    ),
  );
}

describe('self-hosted fonts', () => {
  it('import exactly Oswald 700 and Roboto 400 and 700, in the latin and latin-ext subsets', () => {
    expect([...imports].sort()).toEqual([...expectedImports].sort());
  });

  it('resolve to installed stylesheets whose font files are bundled locally', () => {
    for (const specifier of imports) {
      const file = resolveImport(specifier);
      expect(existsSync(file), specifier).toBe(true);
      const css = readFileSync(file, 'utf8');
      const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) =>
        (m[1] ?? '').replace(/['"]/g, ''),
      );
      expect(urls.length, specifier).toBeGreaterThan(0);
      for (const url of urls) {
        expect(url, specifier).not.toMatch(/^(https?:)?\/\//);
        expect(existsSync(join(dirname(file), url)), `${specifier}: ${url}`).toBe(true);
      }
    }
  });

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

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === '.next') return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(css|tsx?)$/.test(name) && !/\.test(-d)?\.tsx?$|\.test-helper\.ts$/.test(name)
      ? [path]
      : [];
  });
}

describe('no third-party font delivery', () => {
  const files = ['apps/web/src', 'apps/cms/src', 'packages/ui/src'].flatMap((dir) =>
    sourceFiles(join(repoRoot, dir)),
  );

  it('finds the source files it is supposed to scan', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('has no remote URL in any stylesheet', () => {
    for (const file of files.filter((f) => f.endsWith('.css'))) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/https?:\/\//i);
    }
  });

  it('loads no font from a font service in any source file', () => {
    const banned = /next\/font\/google|fonts\.googleapis|fonts\.gstatic|typekit|use\.fontawesome/i;
    for (const file of files) expect(readFileSync(file, 'utf8'), file).not.toMatch(banned);
  });
});
