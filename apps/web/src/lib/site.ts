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

export interface SiteSettings {
  siteUrl: string;
  indexing: boolean;
}

export function readSite(env: Record<string, string | undefined>): SiteSettings {
  const indexing = readIndexing(env.ALLOW_INDEXING);
  const siteUrl = readSiteUrl(env.SITE_URL);
  if (indexing && (env.SITE_URL === undefined || env.SITE_URL === '')) {
    throw new Error('ALLOW_INDEXING=1 needs SITE_URL, so public pages never point at localhost');
  }
  return { siteUrl, indexing };
}

export function siteUrl(): string {
  return readSite(process.env).siteUrl;
}

export function indexingAllowed(): boolean {
  return readSite(process.env).indexing;
}

export function pageUrl(base: string, locale: SiteLocale, path: string): string {
  return `${base}/${locale}${path}`;
}
