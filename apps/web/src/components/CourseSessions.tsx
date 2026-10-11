import { pickLocalized, type RouterInputs } from '@lagoon/router';
import { ScheduleDay } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getEvent, getSessions } from '../lib/api';
import { formatMoment, type SiteLocale } from '../lib/format';
import { withZoneLabel } from '../lib/zone-text';

export interface CourseSessionsProps {
  courseId: RouterInputs['courses']['byId']['courseId'];
  locale: SiteLocale;
}

export async function CourseSessions({ courseId, locale }: CourseSessionsProps) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const [event, sessions] = await Promise.all([getEvent(), getSessions()]);
  const own = sessions.filter((session) => session.courseId === courseId);
  if (own.length === 0) return null;

  return (
    <ScheduleDay
      heading={t('course.sessionsHeading')}
      items={own.map((session) => ({
        id: session.id,
        timeText:
          session.startsAt === null
            ? t('schedule.timeTbd')
            : withZoneLabel(
                t,
                timeZones,
                formatMoment(session.startsAt, event.timeZone, locale),
                event.timeZone,
                session.startsAt,
              ),
        ...(session.startsAt === null ? {} : { dateTime: session.startsAt }),
        title: pickLocalized(session.title, locale),
        location: pickLocalized(session.location, locale),
      }))}
    />
  );
}
