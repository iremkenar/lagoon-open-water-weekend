import { Hero } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '../../../components/JsonLd';
import { PhotoCredits } from '../../../components/PhotoCredits';
import { PhotoBackground } from '../../../components/PhotoBackground';
import { pageImageId } from '../../../lib/images';
import { routing } from '../../../i18n/routing';
import { metadataFor } from '../../../lib/page-metadata';
import { siteUrl } from '../../../lib/site';
import { breadcrumbJsonLd } from '../../../lib/structured-data';

interface CreditsProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CreditsProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale });
  return metadataFor({
    locale,
    path: '/photo-credits',
    title: t('credits.title'),
    description: t('credits.description'),
  });
}

export default async function PhotoCreditsPage({ params }: CreditsProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('nav.home'), url: `${siteUrl()}/${locale}` },
          { name: t('credits.title'), url: `${siteUrl()}/${locale}/photo-credits` },
        ])}
      />
      <Hero
        compact
        title={t('credits.title')}
        lead={t('credits.lead')}
        background={<PhotoBackground imageId={pageImageId('photoCredits')} priority />}
      />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <PhotoCredits locale={locale} />
      </div>
    </>
  );
}
