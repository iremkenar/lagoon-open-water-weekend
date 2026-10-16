import { pickLocalized, type CourseView } from '@lagoon/shared';
import { Badge, Card, CourseStatusBadge, type HeadingLevel } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getCourses, getEvent } from '../lib/api';
import { durationUnits } from '../lib/duration-units';
import { formatDistance, formatMoment, formatTimeLimit, type SiteLocale } from '../lib/format';
import { withZoneLabel } from '../lib/zone-text';

export interface CourseCardsProps {
  locale: SiteLocale;
  headingLevel?: HeadingLevel;
}

export async function CourseCards({ locale, headingLevel = 3 }: CourseCardsProps) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const [event, courses] = await Promise.all([getEvent(), getCourses()]);
  const statusLabels = {
    upcoming: t('courseStatus.upcoming'),
    'in-progress': t('courseStatus.inProgress'),
    finished: t('courseStatus.finished'),
  };

  if (courses.length === 0) return <p>{t('courses.empty')}</p>;

  const startText = (course: CourseView) =>
    course.startsAt === null
      ? t('course.startTimeTbd')
      : t('course.startsAt', {
          moment: withZoneLabel(
            t,
            timeZones,
            formatMoment(course.startsAt, event.timeZone, locale),
            event.timeZone,
            course.startsAt,
          ),
        });

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <Card
          key={course.id}
          as="li"
          headingLevel={headingLevel}
          heading={pickLocalized(course.title, locale)}
          href={`/${locale}/courses/${encodeURIComponent(course.id)}`}
          badges={
            <>
              <Badge>{formatDistance(course.distanceMeters, locale)}</Badge>
              {course.status === null ? null : (
                <CourseStatusBadge status={course.status} labels={statusLabels} />
              )}
            </>
          }
        >
          <p>{startText(course)}</p>
          <p className="text-fg-muted">
            {course.timeLimitSeconds === null
              ? t('course.noTimeLimit')
              : t('course.timeLimitLine', {
                  limit: formatTimeLimit(course.timeLimitSeconds, durationUnits(t)),
                })}
          </p>
        </Card>
      ))}
    </ul>
  );
}
