import { pickLocalized, type RouterInputs } from '@lagoon/router';
import { Breadcrumbs, Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CourseDetails } from '../../../../components/CourseDetails';
import { CourseMap } from '../../../../components/maps/CourseMap';
import { CourseSessions } from '../../../../components/CourseSessions';
import { JsonLd } from '../../../../components/JsonLd';
import { PhotoBackground } from '../../../../components/PhotoBackground';
import { courseImageId } from '../../../../lib/images';
import { routing } from '../../../../i18n/routing';
import { getCourse, getEvent } from '../../../../lib/api';
import { metadataFor } from '../../../../lib/page-metadata';
import { siteUrl } from '../../../../lib/site';
import { breadcrumbJsonLd, courseJsonLd } from '../../../../lib/structured-data';

interface CourseProps {
  params: Promise<{ locale: string; courseId: RouterInputs['courses']['byId']['courseId'] }>;
}

export async function generateMetadata({ params }: CourseProps): Promise<Metadata> {
  const { locale, courseId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const course = await getCourse(courseId);
  return metadataFor({
    locale,
    path: `/courses/${encodeURIComponent(course.id)}`,
    title: pickLocalized(course.title, locale),
    description: pickLocalized(course.description, locale),
  });
}

export default async function CoursePage({ params }: CourseProps) {
  const { locale, courseId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const [course, event] = await Promise.all([getCourse(courseId), getEvent()]);
  const title = pickLocalized(course.title, locale);
  const photo = courseImageId(course.id);

  return (
    <>
      <JsonLd data={courseJsonLd({ course, event, locale, base: siteUrl() })} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t('nav.home'), url: `${siteUrl()}/${locale}` },
          { name: t('nav.courses'), url: `${siteUrl()}/${locale}/courses` },
          { name: title, url: `${siteUrl()}/${locale}/courses/${encodeURIComponent(course.id)}` },
        ])}
      />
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
      <Hero
        compact
        eyebrow={t('course.details')}
        title={title}
        background={photo === null ? undefined : <PhotoBackground imageId={photo} priority />}
      />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <CourseDetails course={course} event={event} locale={locale} />
        <CourseMap course={course} locale={locale} />
        <Suspense fallback={<Skeleton label={t('course.loadingSessions')} lines={2} />}>
          <CourseSessions courseId={course.id} locale={locale} />
        </Suspense>
      </div>
    </>
  );
}
