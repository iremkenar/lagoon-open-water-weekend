import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { yellowViolations } from './tokens/yellow-usage.test-helper';

const repoRoot = join(import.meta.dirname, '..', '..', '..');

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

describe('yellowViolations', () => {
  it('flags the yellow fill used as a text colour', () => {
    expect(yellowViolations('<p className="text-accent">x</p>')).toHaveLength(1);
    expect(yellowViolations('p { color: var(--lg-color-accent); }')).toHaveLength(1);
  });

  it('flags yellow text that has no dark surface in the same file', () => {
    expect(yellowViolations('<p className="text-accent-on-dark">x</p>')).toHaveLength(1);
  });

  it('accepts yellow text on an inverse surface and yellow fills behind dark text', () => {
    expect(
      yellowViolations(
        '<div className="bg-surface-inverse"><p className="text-accent-on-dark">x</p></div>',
      ),
    ).toEqual([]);
    expect(yellowViolations('<a className="bg-accent text-on-accent">x</a>')).toEqual([]);
  });
});

describe('yellow in the source', () => {
  const files = ['apps/web/src', 'apps/cms/src', 'packages/ui/src'].flatMap((dir) =>
    sourceFiles(join(repoRoot, dir)),
  );

  it('is never text on a light surface', () => {
    for (const file of files.filter((f) => !f.endsWith('tokens.css'))) {
      expect(yellowViolations(readFileSync(file, 'utf8')), file).toEqual([]);
    }
  });
});
