import { KeyDates } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getEvent } from '../lib/api';
import { formatDateRange, formatMoment, type SiteLocale } from '../lib/format';
import { withZoneLabel } from '../lib/zone-text';

export async function KeyDatesSection({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const event = await getEvent();
  const moment = (instant: string) =>
    withZoneLabel(
      t,
      timeZones,
      formatMoment(instant, event.timeZone, locale),
      event.timeZone,
      instant,
    );

  return (
    <KeyDates
      heading={t('home.keyDatesHeading')}
      items={[
        {
          id: 'registration-closes',
          label: t('keyDates.registrationCloses'),
          dateTime: event.keyDates.registrationCloses,
          display: moment(event.keyDates.registrationCloses),
        },
        {
          id: 'start-lists-published',
          label: t('keyDates.startListsPublished'),
          dateTime: event.keyDates.startListsPublished,
          display: moment(event.keyDates.startListsPublished),
        },
        {
          id: 'race-weekend',
          label: t('keyDates.raceWeekend'),
          display: formatDateRange(event.raceWeekend.first, event.raceWeekend.last, locale),
        },
      ]}
    />
  );
}
