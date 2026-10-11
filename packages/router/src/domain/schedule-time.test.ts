import { describe, expect, it } from 'vitest';
import { zonedInstant } from './schedule-time';

describe('zonedInstant', () => {
  it('attaches the offset of the zone to a local date and time', () => {
    expect(zonedInstant('2027-06-05', '08:30', 'Europe/Istanbul')).toBe(
      '2027-06-05T08:30:00+03:00',
    );
  });

  it('uses the offset in force on that date', () => {
    expect(zonedInstant('2027-01-15', '08:30', 'Europe/Berlin')).toBe('2027-01-15T08:30:00+01:00');
    expect(zonedInstant('2027-07-15', '08:30', 'Europe/Berlin')).toBe('2027-07-15T08:30:00+02:00');
  });

  it('handles a zone behind UTC', () => {
    expect(zonedInstant('2027-06-05', '23:15', 'America/New_York')).toBe(
      '2027-06-05T23:15:00-04:00',
    );
  });

  it('refers to the same moment as the equivalent UTC time', () => {
    const instant = zonedInstant('2027-06-05', '08:30', 'Europe/Istanbul');
    expect(new Date(instant).toISOString()).toBe('2027-06-05T05:30:00.000Z');
  });
});
