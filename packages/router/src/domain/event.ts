import { z } from 'zod';
import { zonedInstant } from './schedule-time';

const calendarDate = z.iso.date();
const instantWithOffset = z.iso.datetime({ offset: true });

function isKnownTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function dayAfter(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export const eventSchema = z
  .object({
    name: z.string().min(1),
    timeZone: z.string().refine(isKnownTimeZone, { message: 'Unknown time zone' }),
    days: z.object({ friday: calendarDate, saturday: calendarDate, sunday: calendarDate }),
    keyDates: z.object({
      registrationCloses: instantWithOffset,
      startListsPublished: instantWithOffset,
    }),
  })
  .refine(
    ({ days }) =>
      days.saturday === dayAfter(days.friday) && days.sunday === dayAfter(days.saturday),
    { message: 'The race days must be consecutive', path: ['days'] },
  )
  .refine(
    ({ keyDates }) =>
      Date.parse(keyDates.registrationCloses) <= Date.parse(keyDates.startListsPublished),
    { message: 'Start lists cannot be published before registration closes', path: ['keyDates'] },
  )
  .refine(
    ({ keyDates, days, timeZone }) => {
      if (!isKnownTimeZone(timeZone)) return true;
      try {
        return (
          Date.parse(keyDates.startListsPublished) <
          Date.parse(zonedInstant(days.friday, '00:00', timeZone))
        );
      } catch {
        return false;
      }
    },
    { message: 'Key dates must come before the race weekend', path: ['keyDates'] },
  );
export type EventInfo = z.infer<typeof eventSchema>;

export function raceWeekend(event: EventInfo): { first: string; last: string } {
  return { first: event.days.friday, last: event.days.sunday };
}
