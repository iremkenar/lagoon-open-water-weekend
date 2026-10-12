import { pickLocalized } from '@lagoon/router';
import { Badge, Skeleton } from '@lagoon/ui';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { getCourses } from '../lib/api';
import { formatDistance, type SiteLocale } from '../lib/format';
import { CourseResults } from './CourseResults';
import { CourseStartList } from './CourseStartList';

export type CourseSectionView = 'results' | 'startLists';

export interface CourseSectionsProps {
  locale: SiteLocale;
  view: CourseSectionView;
}

export async function CourseSections({ locale, view }: CourseSectionsProps) {
  const t = await getTranslations({ locale });
  const courses = await getCourses();
  if (courses.length === 0) return <p>{t('courses.empty')}</p>;

  return (
    <div className="space-y-10">
      {courses.map((course) => {
        const title = pickLocalized(course.title, locale);
        const headingId = `${view}-${course.id}`;
        const loading =
          view === 'results'
            ? t('results.loadingCourse', { course: title })
            : t('startLists.loadingCourse', { course: title });
        return (
          <section key={course.id} aria-labelledby={headingId} className="space-y-4">
            <h2
              id={headingId}
              className="font-heading flex flex-wrap items-center gap-3 text-2xl font-bold uppercase"
            >
              {title}
              <Badge>{formatDistance(course.distanceMeters, locale)}</Badge>
            </h2>
            <Suspense fallback={<Skeleton label={loading} lines={4} />}>
              {view === 'results' ? (
                <CourseResults courseId={course.id} courseTitle={title} locale={locale} />
              ) : (
                <CourseStartList courseId={course.id} courseTitle={title} locale={locale} />
              )}
            </Suspense>
          </section>
        );
      })}
    </div>
  );
}
