import { describe, expect, it } from 'vitest';
import { zonedInstant } from './schedule-time';

describe('zonedInstant', () => {
  it('attaches the offset of the zone to a local date and time', () => {
    expect(zonedInstant('2027-05-29', '08:30', 'Europe/Istanbul')).toBe(
      '2027-05-29T08:30:00+03:00',
    );
  });

  it('uses the offset in force on that date', () => {
    expect(zonedInstant('2027-01-15', '08:30', 'Europe/Berlin')).toBe('2027-01-15T08:30:00+01:00');
    expect(zonedInstant('2027-07-15', '08:30', 'Europe/Berlin')).toBe('2027-07-15T08:30:00+02:00');
  });

  it('handles a zone behind UTC', () => {
    expect(zonedInstant('2027-05-29', '23:15', 'America/New_York')).toBe(
      '2027-05-29T23:15:00-04:00',
    );
  });

  it('refers to the same moment as the equivalent UTC time', () => {
    const instant = zonedInstant('2027-05-29', '08:30', 'Europe/Istanbul');
    expect(new Date(instant).toISOString()).toBe('2027-05-29T05:30:00.000Z');
  });
});

describe('zonedInstant around clock changes', () => {
  it.each([
    ['Europe/Berlin', '2027-03-28', '02:00'],
    ['Europe/Berlin', '2027-03-28', '02:30'],
    ['America/New_York', '2027-03-14', '02:00'],
    ['America/New_York', '2027-03-14', '02:30'],
    ['Africa/Cairo', '2027-04-30', '00:00'],
  ])('rejects a time that does not exist: %s %s %s', (zone, date, time) => {
    expect(() => zonedInstant(date, time, zone)).toThrow(
      `${date} ${time} does not exist in ${zone} because the clocks move forward`,
    );
  });

  it.each([
    ['Europe/Berlin', '2027-10-31', '02:00'],
    ['Europe/Berlin', '2027-10-31', '02:30'],
    ['America/New_York', '2027-11-07', '01:00'],
    ['America/New_York', '2027-11-07', '01:30'],
  ])('rejects a time that happens twice: %s %s %s', (zone, date, time) => {
    expect(() => zonedInstant(date, time, zone)).toThrow(
      `${date} ${time} is ambiguous in ${zone} because the clocks move back`,
    );
  });

  it('accepts the minutes either side of the spring-forward gap', () => {
    expect(zonedInstant('2027-03-28', '01:59', 'Europe/Berlin')).toBe('2027-03-28T01:59:00+01:00');
    expect(zonedInstant('2027-03-28', '03:00', 'Europe/Berlin')).toBe('2027-03-28T03:00:00+02:00');
    expect(zonedInstant('2027-03-14', '01:59', 'America/New_York')).toBe(
      '2027-03-14T01:59:00-05:00',
    );
    expect(zonedInstant('2027-03-14', '03:00', 'America/New_York')).toBe(
      '2027-03-14T03:00:00-04:00',
    );
  });

  it('accepts the minutes either side of the repeated hour', () => {
    expect(zonedInstant('2027-10-31', '01:59', 'Europe/Berlin')).toBe('2027-10-31T01:59:00+02:00');
    expect(zonedInstant('2027-10-31', '03:00', 'Europe/Berlin')).toBe('2027-10-31T03:00:00+01:00');
    expect(zonedInstant('2027-11-07', '00:59', 'America/New_York')).toBe(
      '2027-11-07T00:59:00-04:00',
    );
    expect(zonedInstant('2027-11-07', '02:00', 'America/New_York')).toBe(
      '2027-11-07T02:00:00-05:00',
    );
  });

  it('never rejects a time in Europe/Istanbul, which has no clock changes', () => {
    const dates = Array.from({ length: 366 }, (_, day) =>
      new Date(Date.UTC(2027, 0, 1 + day)).toISOString().slice(0, 10),
    );
    for (const date of dates) {
      for (let hour = 0; hour < 24; hour += 1) {
        const time = `${String(hour).padStart(2, '0')}:30`;
        expect(zonedInstant(date, time, 'Europe/Istanbul')).toBe(`${date}T${time}:00+03:00`);
      }
    }
  });
});

describe('zonedInstant in a zone with a 30-minute clock change', () => {
  const zone = 'Australia/Lord_Howe';

  it('rejects a time inside the half-hour spring-forward gap', () => {
    expect(() => zonedInstant('2027-10-03', '02:15', zone)).toThrow('does not exist');
  });

  it('accepts the minutes either side of the half-hour gap', () => {
    expect(zonedInstant('2027-10-03', '01:59', zone)).toBe('2027-10-03T01:59:00+10:30');
    expect(zonedInstant('2027-10-03', '02:30', zone)).toBe('2027-10-03T02:30:00+11:00');
  });

  it('rejects a time inside the repeated half hour', () => {
    expect(() => zonedInstant('2027-04-04', '01:45', zone)).toThrow('is ambiguous');
  });

  it('accepts the minutes either side of the repeated half hour', () => {
    expect(zonedInstant('2027-04-04', '01:29', zone)).toBe('2027-04-04T01:29:00+11:00');
    expect(zonedInstant('2027-04-04', '02:00', zone)).toBe('2027-04-04T02:00:00+10:30');
  });
});

describe('zonedInstant with malformed input', () => {
  it.each(['2027-02-30', '2027-13-01', '2027-5-29', 'tomorrow', ''])(
    'rejects the date "%s"',
    (date) => {
      expect(() => zonedInstant(date, '08:30', 'Europe/Istanbul')).toThrow(
        'is not a calendar date',
      );
    },
  );

  it.each(['24:00', '25:61', '8:30', '08:60', 'noon', ''])('rejects the time "%s"', (time) => {
    expect(() => zonedInstant('2027-05-29', time, 'Europe/Istanbul')).toThrow(
      'is not a time between 00:00 and 23:59',
    );
  });
});
