import type { Metadata } from 'next';
import { locales } from '../i18n/locales';
import type { SiteLocale } from './format';
import { pageUrl } from './site';

const defaultLocale: SiteLocale = 'en';

const openGraphLocale: Record<SiteLocale, string> = { tr: 'tr_TR', en: 'en_GB' };

export interface PageMetadataInput {
  base: string;
  locale: SiteLocale;
  path: string;
  title?: string | undefined;
  description: string;
  siteName: string;
  indexing: boolean;
}

export function pageMetadata({
  base,
  locale,
  path,
  title,
  description,
  siteName,
  indexing,
}: PageMetadataInput): Metadata {
  const url = pageUrl(base, locale, path);
  const languages = {
    ...Object.fromEntries(locales.map((code) => [code, pageUrl(base, code, path)])),
    'x-default': pageUrl(base, defaultLocale, path),
  };
  return {
    ...(title === undefined ? {} : { title }),
    description,
    alternates: { canonical: url, languages },
    openGraph: {
      type: 'website',
      siteName,
      title: title ?? siteName,
      description,
      url,
      locale: openGraphLocale[locale],
      alternateLocale: locales
        .filter((code) => code !== locale)
        .map((code) => openGraphLocale[code]),
    },
    ...(indexing ? {} : { robots: { index: false, follow: false } }),
  };
}
