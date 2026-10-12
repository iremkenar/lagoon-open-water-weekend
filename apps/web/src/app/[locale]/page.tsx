import { EntryTile, Hero, Skeleton, WaveDivider } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseCards } from '../../components/CourseCards';
import { EventStructuredData } from '../../components/EventStructuredData';
import { KeyDatesSection } from '../../components/KeyDatesSection';
import { PhotoBackground } from '../../components/PhotoBackground';
import { heroImageId } from '../../lib/images';
import { routing } from '../../i18n/routing';
import { metadataFor } from '../../lib/page-metadata';

interface HomeProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomeProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale });
  return metadataFor({ locale, path: '', description: t('home.description') });
}

export default async function HomePage({
  params,
  searchParams,
}: HomeProps & { searchParams: Promise<{ hero?: string | string[] }> }) {
  const { locale } = await params;
  const { hero } = await searchParams;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <Suspense fallback={null}>
        <EventStructuredData locale={locale} />
      </Suspense>
      <Hero
        eyebrow={t('home.eyebrow')}
        title={t('site.name')}
        lead={t('home.lead')}
        background={
          <PhotoBackground
            imageId={heroImageId(typeof hero === 'string' ? hero : undefined)}
            priority
          />
        }
      />
      <div className="bg-surface-inverse">
        <WaveDivider tone="surface" />
      </div>
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10">
        <ul className="grid gap-4 sm:grid-cols-2">
          <li>
            <EntryTile
              href={`/${locale}/courses`}
              title={t('home.tileCoursesTitle')}
              description={t('home.tileCoursesText')}
            />
          </li>
          <li>
            <EntryTile
              href={`/${locale}/schedule`}
              title={t('home.tileScheduleTitle')}
              description={t('home.tileScheduleText')}
            />
          </li>
        </ul>
        <section aria-labelledby="courses-heading" className="space-y-4">
          <h2 id="courses-heading" className="text-xl">
            {t('home.coursesHeading')}
          </h2>
          <Suspense
            fallback={<Skeleton label={t('home.loadingCourses')} variant="cards" lines={4} />}
          >
            <CourseCards locale={locale} />
          </Suspense>
        </section>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-8">
            <Skeleton label={t('home.loadingKeyDates')} lines={2} />
          </div>
        }
      >
        <KeyDatesSection locale={locale} />
      </Suspense>
    </>
  );
}
