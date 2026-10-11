import { pickLocalized, type RouterInputs } from '@lagoon/router';
import { Breadcrumbs, Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseDetails } from '../../../../components/CourseDetails';
import { CourseSessions } from '../../../../components/CourseSessions';
import { routing } from '../../../../i18n/routing';
import { getCourse, getEvent } from '../../../../lib/api';

interface CourseProps {
  params: Promise<{ locale: string; courseId: RouterInputs['courses']['byId']['courseId'] }>;
}

export default async function CoursePage({ params }: CourseProps) {
  const { locale, courseId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const [course, event] = await Promise.all([getCourse(courseId), getEvent()]);
  const title = pickLocalized(course.title, locale);

  return (
    <>
      <div className="mx-auto max-w-5xl px-4 py-2">
        <Breadcrumbs
          label={t('nav.breadcrumb')}
          items={[
            { label: t('nav.home'), href: `/${locale}` },
            { label: t('nav.courses'), href: `/${locale}/courses` },
            { label: title },
          ]}
        />
      </div>
      <Hero compact eyebrow={t('course.details')} title={title} />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <CourseDetails course={course} event={event} locale={locale} />
        <Suspense fallback={<Skeleton label={t('course.loadingSessions')} lines={2} />}>
          <CourseSessions courseId={course.id} locale={locale} />
        </Suspense>
      </div>
    </>
  );
}
