import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { locales } from './locales';

type Tree = { [key: string]: string | Tree };

const sameInEveryLanguage = new Set(['site.name', 'time.withZone']);

function load(locale: string): Tree {
  const path = join(import.meta.dirname, '..', '..', 'messages', `${locale}.json`);
  return JSON.parse(readFileSync(path, 'utf8')) as Tree;
}

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string'
      ? { ...flat, [path]: value }
      : { ...flat, ...flatten(value, path) };
  }, {});
}

const flat = Object.fromEntries(locales.map((locale) => [locale, flatten(load(locale))]));

describe('message files', () => {
  it('have one file per supported locale with at least one message', () => {
    for (const locale of locales) expect(Object.keys(flat[locale] ?? {}).length).toBeGreaterThan(0);
  });

  it('define exactly the same keys in every language', () => {
    const [first, ...rest] = locales;
    const reference = Object.keys(flat[first ?? ''] ?? {}).sort();
    for (const locale of rest) expect(Object.keys(flat[locale] ?? {}).sort()).toEqual(reference);
  });

  it('contain no empty messages', () => {
    for (const locale of locales) {
      for (const [key, value] of Object.entries(flat[locale] ?? {})) {
        expect(value.trim(), `${locale}: ${key}`).not.toBe('');
      }
    }
  });

  it('translate every message except the ones that are the same in all languages', () => {
    const tr = flat.tr ?? {};
    const en = flat.en ?? {};
    for (const key of Object.keys(en)) {
      if (sameInEveryLanguage.has(key)) continue;
      expect(tr[key], key).not.toBe(en[key]);
    }
  });
});

describe('copy that the data owns', () => {
  it.each(['home.description', 'home.lead'])(
    '%s states no counts that the schedule could change',
    (key) => {
      for (const locale of locales) {
        expect(flat[locale]?.[key] ?? '', `${locale}: ${key}`).not.toMatch(
          /\b(one|two|three|four|five|six|bir|iki|üç|dört|beş|altı|\d+)\b/i,
        );
      }
    },
  );
});
