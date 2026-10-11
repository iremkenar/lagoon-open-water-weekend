import { pickLocalized, type CourseView, type EventInfo } from '@lagoon/router';
import { Badge, CourseStatusBadge, FactList, StatusAbbr } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { durationUnits } from '../lib/duration-units';
import { formatDistance, formatMoment, formatTimeLimit, type SiteLocale } from '../lib/format';
import { withZoneLabel } from '../lib/zone-text';

export interface CourseDetailsProps {
  course: CourseView;
  event: Pick<EventInfo, 'timeZone'>;
  locale: SiteLocale;
}

export async function CourseDetails({ course, event, locale }: CourseDetailsProps) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const statusLabels = {
    upcoming: t('courseStatus.upcoming'),
    'in-progress': t('courseStatus.inProgress'),
    finished: t('courseStatus.finished'),
  };
  const units = durationUnits(t);
  const ages =
    course.maximumAge === null
      ? t('course.agesFrom', { min: course.minimumAge })
      : t('course.agesBetween', { min: course.minimumAge, max: course.maximumAge });
  const startTime =
    course.startsAt === null ? (
      t('course.startTimeTbd')
    ) : (
      <time dateTime={course.startsAt}>
        {withZoneLabel(
          t,
          timeZones,
          formatMoment(course.startsAt, event.timeZone, locale),
          event.timeZone,
          course.startsAt,
        )}
      </time>
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Badge>{formatDistance(course.distanceMeters, locale)}</Badge>
        {course.status === null ? null : (
          <CourseStatusBadge status={course.status} labels={statusLabels} />
        )}
      </div>
      <p className="max-w-prose text-lg">{pickLocalized(course.description, locale)}</p>
      <FactList
        items={[
          {
            id: 'distance',
            label: t('course.distance'),
            value: formatDistance(course.distanceMeters, locale),
          },
          {
            id: 'start',
            label: t('course.startLocation'),
            value: pickLocalized(course.startLocation, locale),
          },
          {
            id: 'finish',
            label: t('course.finishLocation'),
            value: pickLocalized(course.finishLocation, locale),
          },
          { id: 'start-time', label: t('course.startTime'), value: startTime },
          {
            id: 'time-limit',
            label: t('course.timeLimit'),
            value:
              course.timeLimitSeconds === null
                ? t('course.noTimeLimit')
                : formatTimeLimit(course.timeLimitSeconds, units),
          },
          { id: 'ages', label: t('course.ages'), value: ages },
          {
            id: 'buoy',
            label: t('course.buoy'),
            value: course.mandatoryBuoy ? t('course.buoyMandatory') : t('course.buoyNotRequired'),
          },
          {
            id: 'timing',
            label: t('course.timing'),
            value: course.timed ? t('course.timed') : t('course.untimed'),
          },
        ]}
      />
      {course.timeLimitSeconds === null ? null : (
        <p className="max-w-prose">
          {t.rich('course.otlNote', {
            limit: formatTimeLimit(course.timeLimitSeconds, units),
            otl: () => <StatusAbbr code="OTL" label={t('status.OTL')} lang={locale} />,
          })}
        </p>
      )}
    </div>
  );
}
