import { describe, expect, it } from 'vitest';
import { defaultSiteUrl, pageUrl, readIndexing, readSite, readSiteUrl } from './site';

describe('readSiteUrl', () => {
  it('uses the local address when SITE_URL is missing or empty', () => {
    expect(readSiteUrl(undefined)).toBe(defaultSiteUrl);
    expect(readSiteUrl('')).toBe(defaultSiteUrl);
  });

  it.each([
    ['https://lagoon.example', 'https://lagoon.example'],
    ['https://lagoon.example/', 'https://lagoon.example'],
    ['http://localhost:3000', 'http://localhost:3000'],
    ['https://Lagoon.Example', 'https://lagoon.example'],
  ])('accepts %s as %s', (value, expected) => {
    expect(readSiteUrl(value)).toBe(expected);
  });

  it.each([
    'lagoon.example',
    'ftp://lagoon.example',
    'javascript:alert(1)',
    'https://lagoon.example/en',
    'https://lagoon.example?x=1',
    'https://lagoon.example#top',
    'https://user:pass@lagoon.example',
    'https://lagoon.example\nSecond line',
    'not a url',
  ])('rejects %j with a one-line message', (value) => {
    let message = '';
    try {
      readSiteUrl(value);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('Invalid SITE_URL');
    expect(message).not.toMatch(/[\r\n]/);
  });
});

describe('readIndexing', () => {
  it('is off unless the flag is exactly 1', () => {
    expect(readIndexing(undefined)).toBe(false);
    expect(readIndexing('')).toBe(false);
    expect(readIndexing('0')).toBe(false);
    expect(readIndexing('1')).toBe(true);
  });

  it.each(['yes', 'true', '2', ' 1'])('rejects %j', (value) => {
    expect(() => readIndexing(value)).toThrow('Invalid ALLOW_INDEXING');
  });
});

describe('pageUrl', () => {
  it('joins the site address, the locale and the path', () => {
    expect(pageUrl('https://lagoon.example', 'tr', '')).toBe('https://lagoon.example/tr');
    expect(pageUrl('https://lagoon.example', 'en', '/courses')).toBe(
      'https://lagoon.example/en/courses',
    );
  });
});

describe('readSite', () => {
  it('uses the local address and no indexing when nothing is set', () => {
    expect(readSite({})).toEqual({ siteUrl: defaultSiteUrl, indexing: false });
  });

  it('reads both settings', () => {
    expect(readSite({ SITE_URL: 'https://lagoon.example/', ALLOW_INDEXING: '1' })).toEqual({
      siteUrl: 'https://lagoon.example',
      indexing: true,
    });
  });

  it('refuses to allow indexing without a SITE_URL, so no public page points at localhost', () => {
    expect(() => readSite({ ALLOW_INDEXING: '1' })).toThrow('ALLOW_INDEXING=1 needs SITE_URL');
    expect(() => readSite({ ALLOW_INDEXING: '1', SITE_URL: '' })).toThrow(
      'ALLOW_INDEXING=1 needs SITE_URL',
    );
  });

  it('allows the local address while indexing is off', () => {
    expect(readSite({ ALLOW_INDEXING: '0' }).siteUrl).toBe(defaultSiteUrl);
  });

  it('still rejects an invalid value of either setting', () => {
    expect(() => readSite({ SITE_URL: 'nope' })).toThrow('Invalid SITE_URL');
    expect(() => readSite({ ALLOW_INDEXING: 'yes' })).toThrow('Invalid ALLOW_INDEXING');
  });
});
