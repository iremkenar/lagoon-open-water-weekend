import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import { postcssPlugins } from '../../../tests/postcss-config.test-helper';

const webRoot = join(import.meta.dirname, '..');
const globalCss = readFileSync(join(import.meta.dirname, 'app', 'globals.css'), 'utf8');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(css|tsx)$/.test(name) ? [path] : [];
  });
}

describe('global stylesheet', () => {
  it('loads Tailwind, then the shared tokens, theme and fonts, in that order', () => {
    const imports = [...globalCss.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(imports).toEqual([
      'tailwindcss',
      '@lagoon/ui/tokens.css',
      '@lagoon/ui/theme.css',
      '@lagoon/ui/fonts.css',
    ]);
  });

  it('tells Tailwind to scan the shared UI package, which lives outside this app', () => {
    const source = /@source\s+['"]([^'"]+)['"]/.exec(globalCss)?.[1];
    expect(source).toBeDefined();
    expect(existsSync(join(import.meta.dirname, 'app', source ?? ''))).toBe(true);
    expect(join(import.meta.dirname, 'app', source ?? '')).toBe(
      join(webRoot, '..', '..', 'packages', 'ui', 'src'),
    );
  });
});

describe('web build configuration', () => {
  it('enables only the Tailwind plugin in the PostCSS config', async () => {
    expect(await postcssPlugins(join(webRoot, 'postcss.config.mjs'))).toEqual([
      '@tailwindcss/postcss',
    ]);
  });

  it('transpiles the shared UI and router packages, which ship TypeScript source', () => {
    expect(nextConfig.transpilePackages).toEqual(['@lagoon/ui', '@lagoon/router']);
  });

  it('uses the global not-found page, so unknown paths get a document with a lang attribute', () => {
    expect(nextConfig.experimental?.globalNotFound).toBe(true);
  });
});

describe('colours in the app', () => {
  const files = sourceFiles(join(import.meta.dirname));

  it('are never written as raw values, only taken from the tokens', () => {
    expect(files.length).toBeGreaterThan(3);
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(
        /#[0-9a-f]{3}(?:[0-9a-f]{3})?\b|rgba?\(|hsla?\(/i,
      );
    }
  });
});
