import { describe, expect, it } from 'vitest';
import { eventSchema, raceWeekend, type EventInfo } from './event';

const event: EventInfo = {
  name: 'Test weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
};

describe('eventSchema', () => {
  it('accepts a weekend with a valid zone and consecutive days', () => {
    expect(eventSchema.safeParse(event).success).toBe(true);
  });

  it.each([
    ['an unknown time zone', { timeZone: 'Mars/Olympus' }],
    ['days that are not consecutive', { days: { ...event.days, sunday: '2027-05-31' } }],
    ['a day that is not a calendar date', { days: { ...event.days, friday: '2027-02-30' } }],
    [
      'a key date without a UTC offset',
      { keyDates: { ...event.keyDates, registrationCloses: '2027-05-24T17:00:00' } },
    ],
    [
      'start lists published before registration closes',
      { keyDates: { ...event.keyDates, startListsPublished: '2027-05-24T09:00:00+03:00' } },
    ],
    [
      'a Friday midnight that does not exist in the zone',
      {
        timeZone: 'Africa/Cairo',
        days: { friday: '2027-04-30', saturday: '2027-05-01', sunday: '2027-05-02' },
        keyDates: {
          registrationCloses: '2027-04-20T17:00:00+03:00',
          startListsPublished: '2027-04-22T12:00:00+03:00',
        },
      },
    ],
    [
      'a key date after the race weekend starts',
      { keyDates: { ...event.keyDates, startListsPublished: '2027-05-28T09:00:00+03:00' } },
    ],
  ])('rejects %s', (_label, change) => {
    expect(eventSchema.safeParse({ ...event, ...change }).success).toBe(false);
  });
});

describe('raceWeekend', () => {
  it('runs from the Friday to the Sunday', () => {
    expect(raceWeekend(event)).toEqual({ first: '2027-05-28', last: '2027-05-30' });
  });
});
