import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const appDirs = ['apps/web/src', 'apps/cms/src'];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test(-d)?\.tsx?$/.test(name) ? [path] : [];
  });
}

// Module specifiers in static imports (also multi-line), side-effect imports, re-exports,
// dynamic import() and require(). This is a text scan, not a parser, so it is best-effort.
const importSpecifier = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;

// Imports an app must never contain: the API app, its package name or its store.
export function forbiddenImports(source: string): string[] {
  return [...source.matchAll(importSpecifier)]
    .map((m) => m[1] ?? '')
    .filter(
      (spec) =>
        /^@lagoon\/api(\/|$)/.test(spec) ||
        /apps\/api/.test(spec) ||
        /(^|\/)store(\.|\/|$)/.test(spec),
    );
}

// AppRouter may only be imported as a type, so no router code reaches an app's runtime.
// Whole import statements are scanned, so multi-line imports are covered, and a per-member
// `type` modifier (`import { type AppRouter }`) counts as type-only.
export function valueImportsOfAppRouter(source: string): string[] {
  const statement = /\bimport\s+(?!type\b)([^'";]*?)\s*from\s*['"][^'"]+['"]/g;
  return [...source.matchAll(statement)]
    .filter((m) => /\bAppRouter\b/.test((m[1] ?? '').replace(/\btype\s+\w+(\s+as\s+\w+)?/g, '')))
    .map((m) => m[0]);
}

// Secondary check: a type or interface in an app that mirrors an API shape by hand.
// A declaration is allowed only if it is derived from the router's inferred types.
const apiNames = ['Session', 'Result', 'ResultStatus', 'Day', 'Store'];
const apiFields = /\b(finishSeconds|courseId|bib)\s*\??:\s*(string|number|null)/;

export function handWrittenApiTypes(source: string): string[] {
  const violations: string[] = [];
  const declaration = /^\s*(?:export\s+)?(?:type|interface)\s+(\w+)[^=\n{]*(=[^;\n]*|\{[^}]*\})/gm;
  for (const match of source.matchAll(declaration)) {
    const [text = '', name = '', body = ''] = match;
    const derived = /RouterOutputs|RouterInputs|AppRouter/.test(body);
    if (apiNames.includes(name) && !derived) violations.push(text.trim());
    else if (apiFields.test(body) && !derived) violations.push(text.trim());
  }
  return violations;
}

describe('the scanners detect what they are meant to detect', () => {
  it('flags imports of the API app and its store', () => {
    expect(forbiddenImports("import { createStore } from '../../api/src/store';")).toHaveLength(1);
    expect(forbiddenImports("import x from '@lagoon/api';")).toHaveLength(1);
    expect(forbiddenImports("import x from '../../../apps/api/src/server';")).toHaveLength(1);
    expect(
      forbiddenImports("import {\n  createStore,\n} from '../../api/src/store';"),
    ).toHaveLength(1);
    expect(forbiddenImports("const s = await import('../../api/src/store');")).toHaveLength(1);
    expect(forbiddenImports("const s = require('@lagoon/api');")).toHaveLength(1);
    expect(forbiddenImports("import '../../api/src/store';")).toHaveLength(1);
    expect(forbiddenImports("export { createStore } from '../../api/src/store';")).toHaveLength(1);
    expect(forbiddenImports("import { trpc } from '../lib/trpc';")).toEqual([]);
    expect(forbiddenImports("import type { AppRouter } from '@lagoon/router';")).toEqual([]);
  });

  it('flags a value import of AppRouter', () => {
    expect(valueImportsOfAppRouter("import { AppRouter } from '@lagoon/router';")).toHaveLength(1);
    expect(valueImportsOfAppRouter("import type { AppRouter } from '@lagoon/router';")).toEqual([]);
    expect(
      valueImportsOfAppRouter("import {\n  AppRouter,\n  appRouter,\n} from '@lagoon/router';"),
    ).toHaveLength(1);
    expect(valueImportsOfAppRouter("import AppRouter from '@lagoon/router';")).toHaveLength(1);
    expect(valueImportsOfAppRouter("import { type AppRouter } from '@lagoon/router';")).toEqual([]);
    expect(
      valueImportsOfAppRouter(
        "import {\n  type AppRouter,\n  type RouterOutputs,\n} from '@lagoon/router';",
      ),
    ).toEqual([]);
    expect(valueImportsOfAppRouter("import { createCaller } from '@lagoon/router';")).toEqual([]);
  });

  it('flags hand-written API types but allows derived ones', () => {
    expect(handWrittenApiTypes('type Session = { id: string };')).toHaveLength(1);
    expect(handWrittenApiTypes('interface Row { bib: number; name: string }')).toHaveLength(1);
    expect(handWrittenApiTypes('type Row = { courseId: string };')).toHaveLength(1);
    expect(
      handWrittenApiTypes("type Session = RouterOutputs['schedule']['list'][number];"),
    ).toEqual([]);
    expect(handWrittenApiTypes('type Props = { title: string };')).toEqual([]);
  });
});

describe.each(appDirs)('%s', (dir) => {
  const files = sourceFiles(join(root, dir));

  it('has source files to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('never imports apps/api or its store', () => {
    for (const file of files) {
      expect({ file, found: forbiddenImports(readFileSync(file, 'utf8')) }).toEqual({
        file,
        found: [],
      });
    }
  });

  it('imports AppRouter as a type only', () => {
    for (const file of files) {
      expect({ file, found: valueImportsOfAppRouter(readFileSync(file, 'utf8')) }).toEqual({
        file,
        found: [],
      });
    }
  });

  it('declares no API types by hand (secondary grep check)', () => {
    for (const file of files) {
      expect({ file, found: handWrittenApiTypes(readFileSync(file, 'utf8')) }).toEqual({
        file,
        found: [],
      });
    }
  });
});
