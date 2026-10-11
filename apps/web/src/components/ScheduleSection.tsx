import { daySchema, pickLocalized } from '@lagoon/router';
import { ScheduleDay } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getEvent, getSessions } from '../lib/api';
import { formatDay, formatTime, type SiteLocale } from '../lib/format';
import { zoneLabel } from '../lib/zone-label';
import { withZoneLabel } from '../lib/zone-text';

export async function ScheduleSection({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const [event, sessions] = await Promise.all([getEvent(), getSessions()]);
  const referenceInstant =
    sessions.find((s) => s.startsAt !== null)?.startsAt ?? event.keyDates.registrationCloses;
  const zone = zoneLabel(timeZones, event.timeZone, referenceInstant);

  return (
    <div className="space-y-8">
      <p>{t('schedule.lead', { zone })}</p>
      {daySchema.options.map((day) => (
        <ScheduleDay
          key={day}
          heading={formatDay(event.days[day], locale)}
          emptyLabel={t('schedule.noSessions')}
          items={sessions
            .filter((session) => session.day === day)
            .map((session) => ({
              id: session.id,
              timeText:
                session.startsAt === null
                  ? t('schedule.timeTbd')
                  : withZoneLabel(
                      t,
                      timeZones,
                      formatTime(session.startsAt, event.timeZone, locale),
                      event.timeZone,
                      session.startsAt,
                    ),
              ...(session.startsAt === null ? {} : { dateTime: session.startsAt }),
              title: pickLocalized(session.title, locale),
              location: pickLocalized(session.location, locale),
              ...(session.courseId === null
                ? {}
                : { href: `/${locale}/courses/${encodeURIComponent(session.courseId)}` }),
            }))}
        />
      ))}
    </div>
  );
}
