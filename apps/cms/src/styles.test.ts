import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const cmsRoot = join(import.meta.dirname, '..');
const globalCss = readFileSync(join(import.meta.dirname, 'app', 'globals.css'), 'utf8');

describe('CMS global stylesheet', () => {
  it('loads Tailwind, then the shared tokens, theme and fonts, in that order', () => {
    const imports = [...globalCss.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(imports).toEqual([
      'tailwindcss',
      '@lagoon/ui/tokens.css',
      '@lagoon/ui/theme.css',
      '@lagoon/ui/fonts.css',
    ]);
  });

  it('tells Tailwind to scan the shared UI package', () => {
    const source = /@source\s+['"]([^'"]+)['"]/.exec(globalCss)?.[1] ?? '';
    expect(join(import.meta.dirname, 'app', source)).toBe(
      join(cmsRoot, '..', '..', 'packages', 'ui', 'src'),
    );
  });

  it('has a PostCSS config that enables Tailwind', () => {
    expect(readFileSync(join(cmsRoot, 'postcss.config.mjs'), 'utf8')).toContain(
      '@tailwindcss/postcss',
    );
  });

  it('transpiles the shared UI package, which ships TypeScript source', () => {
    expect(readFileSync(join(cmsRoot, 'next.config.ts'), 'utf8')).toContain("'@lagoon/ui'");
  });
});
