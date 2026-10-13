import { describe, expect, it } from 'vitest';
import { pageMetadata } from './metadata';

const base = 'https://lagoon.example';
const input = {
  base,
  locale: 'en' as const,
  path: '/courses/3km',
  title: '3 km swim',
  description: 'A loop out into open water.',
  siteName: 'Lagoon Open Water Weekend',
  indexing: false,
};

describe('pageMetadata', () => {
  it('sets the title and description', () => {
    const meta = pageMetadata(input);
    expect(meta.title).toBe('3 km swim');
    expect(meta.description).toBe('A loop out into open water.');
  });

  it('points the canonical address at the page in its own language, from the site address', () => {
    expect(pageMetadata(input).alternates?.canonical).toBe(`${base}/en/courses/3km`);
    expect(pageMetadata({ ...input, locale: 'tr' }).alternates?.canonical).toBe(
      `${base}/tr/courses/3km`,
    );
  });

  it('lists both languages and a default as alternates of the same page', () => {
    expect(pageMetadata(input).alternates?.languages).toEqual({
      tr: `${base}/tr/courses/3km`,
      en: `${base}/en/courses/3km`,
      'x-default': `${base}/en/courses/3km`,
    });
  });

  it('lists the same alternates from the Turkish page', () => {
    expect(pageMetadata({ ...input, locale: 'tr' }).alternates?.languages).toEqual({
      tr: `${base}/tr/courses/3km`,
      en: `${base}/en/courses/3km`,
      'x-default': `${base}/en/courses/3km`,
    });
  });

  it('describes the home page without a trailing slash', () => {
    expect(pageMetadata({ ...input, path: '' }).alternates?.canonical).toBe(`${base}/en`);
  });

  it('shares the page as text only: title, description, address and language, no image', () => {
    const og = pageMetadata(input).openGraph as Record<string, unknown>;
    expect(og).toMatchObject({
      type: 'website',
      siteName: 'Lagoon Open Water Weekend',
      title: '3 km swim',
      description: 'A loop out into open water.',
      url: `${base}/en/courses/3km`,
      locale: 'en_GB',
      alternateLocale: ['tr_TR'],
    });
    expect(og).not.toHaveProperty('images');
    expect(og).not.toHaveProperty('videos');
    expect(og).not.toHaveProperty('audio');
  });

  it('uses the Turkish locale codes on the Turkish page', () => {
    const og = pageMetadata({ ...input, locale: 'tr' }).openGraph as Record<string, unknown>;
    expect(og.locale).toBe('tr_TR');
    expect(og.alternateLocale).toEqual(['en_GB']);
  });

  it('uses the site name as the share title when the page has no title of its own', () => {
    const meta = pageMetadata({ ...input, title: undefined });
    expect(meta).not.toHaveProperty('title');
    expect((meta.openGraph as Record<string, unknown>).title).toBe('Lagoon Open Water Weekend');
  });

  it('asks search engines to stay away while indexing is off', () => {
    expect(pageMetadata(input).robots).toEqual({ index: false, follow: false });
  });

  it('adds no robots tag when indexing is on, so error pages can add their own noindex', () => {
    expect(pageMetadata({ ...input, indexing: true })).not.toHaveProperty('robots');
  });

  it('adds no image to the metadata at all', () => {
    expect(JSON.stringify(pageMetadata(input))).not.toMatch(/image/i);
  });
});
