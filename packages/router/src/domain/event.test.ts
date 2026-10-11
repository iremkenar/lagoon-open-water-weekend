import { describe, expect, it } from 'vitest';
import { eventSchema, raceWeekend, type EventInfo } from './event';

const event: EventInfo = {
  name: 'Test weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-06-04', saturday: '2027-06-05', sunday: '2027-06-06' },
  keyDates: {
    registrationCloses: '2027-06-01T12:00:00+03:00',
    startListsPublished: '2027-06-01T18:00:00+03:00',
  },
};

describe('eventSchema', () => {
  it('accepts a weekend with a valid zone and consecutive days', () => {
    expect(eventSchema.safeParse(event).success).toBe(true);
  });

  it.each([
    ['an unknown time zone', { timeZone: 'Mars/Olympus' }],
    ['days that are not consecutive', { days: { ...event.days, sunday: '2027-06-07' } }],
    ['a day that is not a calendar date', { days: { ...event.days, friday: '2027-02-30' } }],
    [
      'a key date without a UTC offset',
      { keyDates: { ...event.keyDates, registrationCloses: '2027-06-01T12:00:00' } },
    ],
    [
      'start lists published before registration closes',
      { keyDates: { ...event.keyDates, startListsPublished: '2027-06-01T09:00:00+03:00' } },
    ],
    [
      'a key date after the race weekend starts',
      { keyDates: { ...event.keyDates, startListsPublished: '2027-06-04T09:00:00+03:00' } },
    ],
  ])('rejects %s', (_label, change) => {
    expect(eventSchema.safeParse({ ...event, ...change }).success).toBe(false);
  });
});

describe('raceWeekend', () => {
  it('runs from the Friday to the Sunday', () => {
    expect(raceWeekend(event)).toEqual({ first: '2027-06-04', last: '2027-06-06' });
  });
});
