import { Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { JsonLd } from '../../../components/JsonLd';
import { ScheduleSection } from '../../../components/ScheduleSection';
import { PhotoBackground } from '../../../components/PhotoBackground';
import { pageImageId } from '../../../lib/images';
import { routing } from '../../../i18n/routing';
import { metadataFor } from '../../../lib/page-metadata';
import { siteUrl } from '../../../lib/site';
import { breadcrumbJsonLd } from '../../../lib/structured-data';

interface ScheduleProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ScheduleProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale });
  return metadataFor({
    locale,
    path: '/schedule',
    title: t('schedule.title'),
    description: t('schedule.description'),
  });
}

export default async function SchedulePage({ params }: ScheduleProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('nav.home'), url: `${siteUrl()}/${locale}` },
          { name: t('schedule.title'), url: `${siteUrl()}/${locale}/schedule` },
        ])}
      />
      <Hero
        compact
        title={t('schedule.title')}
        background={<PhotoBackground imageId={pageImageId('schedule')} priority />}
      />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Suspense fallback={<Skeleton label={t('schedule.loading')} lines={6} />}>
          <ScheduleSection locale={locale} />
        </Suspense>
      </div>
    </>
  );
}
