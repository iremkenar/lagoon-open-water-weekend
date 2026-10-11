import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colourViolations, yellowViolations } from './tokens/colour-usage.test-helper';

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

  it('flags yellow text that has no dark surface around it', () => {
    expect(yellowViolations('<p className="text-accent-on-dark">x</p>')).toHaveLength(1);
  });

  it('flags yellow text on a light card that sits next to a dark band in the same file', () => {
    const source = `
      <>
        <div className="bg-surface-inverse"><p>dark</p></div>
        <div className="bg-surface"><p className="text-accent-on-dark">light card</p></div>
      </>`;
    expect(yellowViolations(source)).toHaveLength(1);
  });

  it('accepts yellow text inside an inverse surface, however deeply nested', () => {
    const source = `
      <div className="bg-surface-inverse">
        <section><p className={'x text-accent-on-dark'}>x</p></section>
      </div>`;
    expect(yellowViolations(source)).toEqual([]);
  });

  it('accepts yellow text on an element that is itself an inverse surface', () => {
    expect(yellowViolations('<p className="bg-surface-inverse text-accent-on-dark">x</p>')).toEqual(
      [],
    );
  });

  it('is not confused by generic type arguments or self-closing tags', () => {
    const source = `
      const rows: Record<string, string> = {};
      <div className="bg-surface-inverse"><br /><img alt="" /><p className="text-accent-on-dark">x</p></div>`;
    expect(yellowViolations(source)).toEqual([]);
  });

  it('accepts yellow fills behind dark text', () => {
    expect(yellowViolations('<a className="bg-accent text-on-accent">x</a>')).toEqual([]);
  });
});

describe('yellowViolations bypass attempts', () => {
  it.each([
    'text-(--lg-color-accent)',
    'text-(color:--lg-color-accent)',
    'text-[var(--lg-color-accent)]',
    'text-[--lg-color-accent]',
    'text-[color:var(--lg-color-accent)]',
    'hover:text-accent',
    'md:hover:text-accent',
    'fill-accent',
    'stroke-accent',
    'decoration-accent',
  ])('flags the yellow fill used as %s', (value) => {
    expect(yellowViolations(`<p className="${value}">x</p>`)).not.toEqual([]);
  });

  it.each(['hover:bg-surface-inverse', 'dark:bg-surface-inverse', 'md:bg-surface-inverse'])(
    'does not count %s as a dark surface, because it is not dark by default',
    (variant) => {
      const source = `<div className="${variant}"><p className="text-accent-on-dark">x</p></div>`;
      expect(yellowViolations(source)).not.toEqual([]);
    },
  );

  it('still accepts a plain inverse surface that also has variants', () => {
    const source =
      '<div className="bg-surface-inverse hover:bg-surface"><p className="text-accent-on-dark">x</p></div>';
    expect(yellowViolations(source)).toEqual([]);
  });

  it('accepts yellow fills, borders and the on-dark text on dark', () => {
    expect(
      yellowViolations('<a className="bg-accent border-button-border text-on-accent">x</a>'),
    ).toEqual([]);
    expect(yellowViolations('<a className="hover:bg-accent text-fg">x</a>')).toEqual([]);
  });
});

describe('colourViolations', () => {
  it.each([
    'bg-white',
    'text-red-500',
    'hover:bg-slate-900',
    'border-black',
    'bg-[#fff]',
    'text-[rgb(1,2,3)]',
    'bg-[oklch(0.5_0.1_200)]',
    'text-[color:var(--lg-color-accent)]',
    'color: #fff;',
  ])('flags %s', (value) => {
    expect(colourViolations(`<p className="${value}">x</p>`)).not.toEqual([]);
  });

  it.each([
    'bg-surface text-fg',
    'bg-accent text-on-accent border-border-strong',
    'text-accent-on-dark bg-surface-inverse',
    'px-4 py-2 rounded-(--lg-radius) text-(length:--lg-text-display)',
    'min-h-(--lg-space-touch) w-[calc(100%-1rem)]',
  ])('accepts %s', (value) => {
    expect(colourViolations(`<p className="${value}">x</p>`)).toEqual([]);
  });
});

describe('colours and yellow in the source', () => {
  const files = ['apps/web/src', 'apps/cms/src', 'packages/ui/src'].flatMap((dir) =>
    sourceFiles(join(repoRoot, dir)),
  );

  it('are taken from the tokens only, and yellow is never text on a light surface', () => {
    expect(files.length).toBeGreaterThan(5);
    for (const file of files.filter((f) => !f.endsWith('tokens.css'))) {
      const source = readFileSync(file, 'utf8');
      expect(colourViolations(source), file).toEqual([]);
      expect(yellowViolations(source), file).toEqual([]);
    }
  });
});
