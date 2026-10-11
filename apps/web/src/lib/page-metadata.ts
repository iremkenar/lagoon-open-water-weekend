import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { SiteLocale } from './format';
import { pageMetadata } from './metadata';
import { indexingAllowed, siteUrl } from './site';

export interface PageMetadataParts {
  locale: SiteLocale;
  path: string;
  title?: string;
  description: string;
}

export async function metadataFor({
  locale,
  path,
  title,
  description,
}: PageMetadataParts): Promise<Metadata> {
  const t = await getTranslations({ locale });
  return pageMetadata({
    base: siteUrl(),
    locale,
    path,
    title,
    description,
    siteName: t('site.name'),
    indexing: indexingAllowed(),
  });
}
