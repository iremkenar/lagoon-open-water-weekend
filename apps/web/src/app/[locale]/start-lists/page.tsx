import { Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseSections } from '../../../components/CourseSections';
import { JsonLd } from '../../../components/JsonLd';
import { PhotoBackground } from '../../../components/PhotoBackground';
import { pageImageId } from '../../../lib/images';
import { routing } from '../../../i18n/routing';
import { metadataFor } from '../../../lib/page-metadata';
import { siteUrl } from '../../../lib/site';
import { breadcrumbJsonLd } from '../../../lib/structured-data';

interface StartListsProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: StartListsProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale });
  return metadataFor({
    locale,
    path: '/start-lists',
    title: t('startLists.title'),
    description: t('startLists.description'),
  });
}

export default async function StartListsPage({ params }: StartListsProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('nav.home'), url: `${siteUrl()}/${locale}` },
          { name: t('startLists.title'), url: `${siteUrl()}/${locale}/start-lists` },
        ])}
      />
      <Hero
        compact
        title={t('startLists.title')}
        lead={t('startLists.lead')}
        background={<PhotoBackground imageId={pageImageId('startLists')} priority />}
      />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <Suspense fallback={<Skeleton label={t('startLists.loading')} lines={6} />}>
          <CourseSections locale={locale} view="startLists" />
        </Suspense>
      </div>
    </>
  );
}
