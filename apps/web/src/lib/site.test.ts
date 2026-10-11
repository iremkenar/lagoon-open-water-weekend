import { describe, expect, it } from 'vitest';
import { defaultSiteUrl, pageUrl, readIndexing, readSiteUrl } from './site';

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
