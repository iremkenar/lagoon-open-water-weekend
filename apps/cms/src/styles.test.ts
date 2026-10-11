import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import { postcssPlugins } from '../../../tests/postcss-config.test-helper';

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
});

describe('CMS build configuration', () => {
  it('enables only the Tailwind plugin in the PostCSS config', async () => {
    expect(await postcssPlugins(join(cmsRoot, 'postcss.config.mjs'))).toEqual([
      '@tailwindcss/postcss',
    ]);
  });

  it('transpiles the shared UI package, which ships TypeScript source', () => {
    expect(nextConfig.transpilePackages).toEqual(['@lagoon/ui']);
  });
});
