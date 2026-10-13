import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from './proxy';

function request(path: string, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

function redirectPath(response: Response): string | null {
  const location = response.headers.get('location');
  return location ? new URL(location).pathname : null;
}

describe('locale negotiation at the site root', () => {
  it('sends a visitor who prefers Turkish to /tr', () => {
    const response = proxy(request('/', { 'accept-language': 'tr-TR,tr;q=0.9,en;q=0.8' }));
    expect(redirectPath(response)).toBe('/tr');
  });

  it('sends a visitor who prefers English to /en', () => {
    const response = proxy(request('/', { 'accept-language': 'en-US,en;q=0.9,tr;q=0.5' }));
    expect(redirectPath(response)).toBe('/en');
  });

  it('follows the quality values and not the order of the list', () => {
    const response = proxy(request('/', { 'accept-language': 'tr;q=0.4, en;q=0.9' }));
    expect(redirectPath(response)).toBe('/en');
  });

  it('falls back to English for any other language', () => {
    const response = proxy(request('/', { 'accept-language': 'de-DE,de;q=0.9,fr;q=0.5' }));
    expect(redirectPath(response)).toBe('/en');
  });

  it('falls back to English when the header is missing', () => {
    expect(redirectPath(proxy(request('/')))).toBe('/en');
  });
});

describe('the URL is the source of truth', () => {
  it('leaves a path that already has a locale alone, whatever the browser prefers', () => {
    const response = proxy(request('/en/results', { 'accept-language': 'tr-TR,tr;q=0.9' }));
    expect(response.headers.get('location')).toBeNull();
  });

  it('ignores a locale cookie from an earlier version of the site', () => {
    const response = proxy(
      request('/', { 'accept-language': 'en-US,en;q=0.9', cookie: 'NEXT_LOCALE=tr' }),
    );
    expect(redirectPath(response)).toBe('/en');
  });
});

describe('cookies', () => {
  const cases: [string, Record<string, string>][] = [
    ['a redirect for Turkish', { 'accept-language': 'tr' }],
    ['a redirect for English', { 'accept-language': 'en' }],
    ['a redirect with no header', {}],
  ];

  for (const [name, headers] of cases) {
    it(`sets no cookie on ${name}`, () => {
      expect(proxy(request('/', headers)).headers.get('set-cookie')).toBeNull();
    });
  }

  it('sets no cookie on a localized page', () => {
    expect(proxy(request('/tr')).headers.get('set-cookie')).toBeNull();
  });
});

describe('unsupported locales', () => {
  it('treats /de as an ordinary path under the default locale', () => {
    const response = proxy(request('/de', { 'accept-language': 'de-DE,de;q=0.9' }));
    expect(redirectPath(response)).toBe('/en/de');
  });

  it('keeps the unknown segment when the visitor prefers Turkish', () => {
    const response = proxy(request('/de/results', { 'accept-language': 'tr' }));
    expect(redirectPath(response)).toBe('/tr/de/results');
  });
});

describe('cookies on a path that already has a locale', () => {
  it('does not redirect or set a cookie when a stale locale cookie disagrees', () => {
    const response = proxy(request('/en/results', { cookie: 'NEXT_LOCALE=tr' }));
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});

describe('proxy matcher', () => {
  const matcher = new RegExp(`^${config.matcher}$`);

  it.each(['/', '/en', '/tr/results', '/en/course/1500m'])('runs for the page %s', (path) => {
    expect(matcher.test(path)).toBe(true);
  });

  it.each([
    '/_next/static/chunks/app.js',
    '/_next/image',
    '/favicon.ico',
    '/en/map.svg',
    '/api/health',
  ])('skips %s', (path) => {
    expect(matcher.test(path)).toBe(false);
  });
});

describe('alternate links', () => {
  it.each(['/en', '/tr/results', '/en/courses/3km'])(
    'sends no Link header for %s, so hreflang comes only from the page metadata',
    (path) => {
      expect(proxy(request(path)).headers.get('link')).toBeNull();
    },
  );
});
