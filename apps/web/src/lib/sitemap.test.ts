import { describe, expect, it } from 'vitest';
import { buildSitemap } from './sitemap';

const base = 'https://lagoon.example';
const entries = buildSitemap(base, ['1500m', '6km']);
const urls = entries.map((entry) => entry.url);

describe('buildSitemap', () => {
  it('lists every page in both languages', () => {
    expect(urls).toEqual(
      expect.arrayContaining([
        `${base}/tr`,
        `${base}/en`,
        `${base}/tr/schedule`,
        `${base}/en/schedule`,
        `${base}/tr/courses`,
        `${base}/en/courses`,
        `${base}/tr/start-lists`,
        `${base}/en/start-lists`,
        `${base}/tr/results`,
        `${base}/en/results`,
        `${base}/tr/photo-credits`,
        `${base}/en/photo-credits`,
      ]),
    );
  });

  it('lists every course in both languages', () => {
    expect(urls).toEqual(
      expect.arrayContaining([
        `${base}/tr/courses/1500m`,
        `${base}/en/courses/1500m`,
        `${base}/tr/courses/6km`,
        `${base}/en/courses/6km`,
      ]),
    );
  });

  it('has exactly two entries for each page and nothing else', () => {
    expect(entries).toHaveLength((6 + 2) * 2);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('tells search engines where the other language of each page is', () => {
    const entry = entries.find((e) => e.url === `${base}/en/courses/6km`);
    expect(entry?.alternates?.languages).toEqual({
      tr: `${base}/tr/courses/6km`,
      en: `${base}/en/courses/6km`,
    });
  });

  it('encodes course ids in the address', () => {
    const encoded = buildSitemap(base, ['a b/c']).map((e) => e.url);
    expect(encoded).toContain(`${base}/en/courses/a%20b%2Fc`);
  });

  it('lists only the fixed pages when there are no courses', () => {
    expect(buildSitemap(base, [])).toHaveLength(12);
  });

  it('invents no modification dates', () => {
    for (const entry of entries) expect(entry).not.toHaveProperty('lastModified');
  });
});
