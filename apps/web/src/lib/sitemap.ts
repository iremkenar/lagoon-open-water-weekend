import type { MetadataRoute } from 'next';
import { locales } from '../i18n/locales';
import { pageUrl } from './site';

export function buildSitemap(base: string, courseIds: readonly string[]): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/schedule',
    '/courses',
    '/start-lists',
    '/results',
    '/photo-credits',
    ...courseIds.map((id) => `/courses/${encodeURIComponent(id)}`),
  ];
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(locales.map((code) => [code, pageUrl(base, code, path)]));
    return locales.map((locale) => ({
      url: pageUrl(base, locale, path),
      alternates: { languages },
    }));
  });
}
