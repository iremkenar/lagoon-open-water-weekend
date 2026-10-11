import type { SiteLocale } from './format';

export const defaultSiteUrl = 'http://localhost:3000';

export function readSiteUrl(value: string | undefined): string {
  if (value === undefined || value === '') return defaultSiteUrl;
  const invalid = new Error(
    `Invalid SITE_URL ${JSON.stringify(value)}: expected an http or https address such as https://example.com`,
  );
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw invalid;
  }
  const originOnly =
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    url.pathname === '/' &&
    url.search === '' &&
    url.hash === '' &&
    url.username === '' &&
    url.password === '';
  if (!originOnly) throw invalid;
  return url.origin;
}

export function readIndexing(value: string | undefined): boolean {
  if (value === undefined || value === '' || value === '0') return false;
  if (value === '1') return true;
  throw new Error(`Invalid ALLOW_INDEXING ${JSON.stringify(value)}: expected 1, or leave it unset`);
}

export function siteUrl(): string {
  return readSiteUrl(process.env.SITE_URL);
}

export function indexingAllowed(): boolean {
  return readIndexing(process.env.ALLOW_INDEXING);
}

export function pageUrl(base: string, locale: SiteLocale, path: string): string {
  return `${base}/${locale}${path}`;
}
