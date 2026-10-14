import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flatten(value, path);
  });
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test(-d)?\.tsx?$|\.test-helper\.ts$/.test(name)
      ? [path]
      : [];
  });
}

const srcRoot = join(import.meta.dirname, '..');
const source = sourceFiles(srcRoot)
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');
const usedKeys = new Set(
  [...source.matchAll(/\bt(?:\.rich|\.raw)?\(\s*'([\w.]+)'\s*[,)]/g)].map((m) => m[1] ?? ''),
);
const definedKeys = flatten(en);
const readDirectly = /^(notFound|timeZones)\./;

describe('message keys', () => {
  it('finds the keys the code asks for', () => {
    expect(usedKeys.size).toBeGreaterThan(5);
  });

  it('are all defined for every key the code asks for', () => {
    const missing = [...usedKeys].filter((key) => !definedKeys.includes(key));
    expect(missing).toEqual([]);
  });

  it('are all used somewhere, so no visitor text is left behind', () => {
    const unused = definedKeys.filter((key) => !usedKeys.has(key) && !readDirectly.test(key));
    expect(unused).toEqual([]);
  });
});
