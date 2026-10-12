import { Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseCards } from '../../../components/CourseCards';
import { JsonLd } from '../../../components/JsonLd';
import { PhotoBackground } from '../../../components/PhotoBackground';
import { pageImageId } from '../../../lib/images';
import { routing } from '../../../i18n/routing';
import { metadataFor } from '../../../lib/page-metadata';
import { siteUrl } from '../../../lib/site';
import { breadcrumbJsonLd } from '../../../lib/structured-data';

interface CoursesProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CoursesProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale });
  return metadataFor({
    locale,
    path: '/courses',
    title: t('courses.title'),
    description: t('courses.description'),
  });
}

export default async function CoursesPage({ params }: CoursesProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('nav.home'), url: `${siteUrl()}/${locale}` },
          { name: t('courses.title'), url: `${siteUrl()}/${locale}/courses` },
        ])}
      />
      <Hero
        compact
        title={t('courses.title')}
        lead={t('courses.lead')}
        background={<PhotoBackground imageId={pageImageId('courses')} priority />}
      />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Suspense
          fallback={<Skeleton label={t('home.loadingCourses')} variant="cards" lines={4} />}
        >
          <CourseCards locale={locale} headingLevel={2} />
        </Suspense>
      </div>
    </>
  );
}
