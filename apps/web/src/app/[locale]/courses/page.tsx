import { Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseCards } from '../../../components/CourseCards';
import { routing } from '../../../i18n/routing';

interface CoursesProps {
  params: Promise<{ locale: string }>;
}

export default async function CoursesPage({ params }: CoursesProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <Hero compact title={t('courses.title')} lead={t('courses.lead')} />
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
