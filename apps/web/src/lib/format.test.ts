import { describe, expect, it } from 'vitest';
import {
  formatDateRange,
  formatDay,
  formatDistance,
  formatTimeLimit,
  formatMoment,
  formatTime,
  offsetLabel,
} from './format';

const instant = '2027-05-24T17:00:00+03:00';
const zone = 'Europe/Istanbul';

describe('offsetLabel', () => {
  it.each([
    ['2027-05-24T17:00:00+03:00', 'UTC+3'],
    ['2027-05-24T17:00:00-04:00', 'UTC-4'],
    ['2027-05-24T17:00:00+05:30', 'UTC+5:30'],
    ['2027-05-24T14:00:00Z', 'UTC'],
    ['2027-05-24T14:00:00+00:00', 'UTC'],
  ])('reads the offset of %s as %s', (value, expected) => {
    expect(offsetLabel(value)).toBe(expected);
  });
});

describe('formatTime', () => {
  it('shows the local wall-clock time of the event zone in 24 hours', () => {
    expect(formatTime('2027-05-29T08:30:00+03:00', zone, 'en')).toBe('08:30');
    expect(formatTime('2027-05-29T08:30:00+03:00', zone, 'tr')).toBe('08:30');
  });

  it('converts an instant given in another offset into the event zone', () => {
    expect(formatTime('2027-05-29T05:30:00Z', zone, 'en')).toBe('08:30');
  });

  it('shows midnight as 00:00 and the last minute as 23:59', () => {
    expect(formatTime('2027-05-29T00:00:00+03:00', zone, 'en')).toBe('00:00');
    expect(formatTime('2027-05-29T23:59:00+03:00', zone, 'en')).toBe('23:59');
  });
});

describe('formatMoment', () => {
  it('shows the weekday, date and time in English', () => {
    const text = formatMoment(instant, zone, 'en');
    expect(text).toContain('Mon');
    expect(text).toContain('24 May 2027');
    expect(text).toContain('17:00');
  });

  it('shows the same moment in Turkish', () => {
    const text = formatMoment(instant, zone, 'tr');
    expect(text).toContain('Pzt');
    expect(text).toContain('24 Mayıs 2027');
    expect(text).toContain('17:00');
  });

  it('uses the event zone, not the zone of the server', () => {
    expect(formatMoment('2027-05-24T14:00:00Z', zone, 'en')).toContain('17:00');
  });

  it('never prints a built-in zone abbreviation', () => {
    expect(formatMoment(instant, zone, 'en')).not.toMatch(/GMT|UTC|TRT|\+03/);
  });
});

describe('formatDay', () => {
  it('shows a calendar date as a full weekday and date without shifting the day', () => {
    expect(formatDay('2027-05-28', 'en').replace(',', '')).toBe('Friday 28 May 2027');
    expect(formatDay('2027-05-30', 'tr').replace(',', '')).toBe('30 Mayıs 2027 Pazar');
  });
});

describe('formatDateRange', () => {
  it('shows a weekend inside one month compactly', () => {
    expect(formatDateRange('2027-05-28', '2027-05-30', 'en')).toBe('28–30 May 2027');
    expect(formatDateRange('2027-05-28', '2027-05-30', 'tr')).toBe('28–30 Mayıs 2027');
  });

  it('shows a weekend across two months', () => {
    expect(formatDateRange('2027-05-30', '2027-06-01', 'en')).toContain('30 May');
    expect(formatDateRange('2027-05-30', '2027-06-01', 'en')).toContain('1 June');
  });
});

describe('formatDistance', () => {
  it.each([
    [1500, 'en', '1.5 km'],
    [1500, 'tr', '1,5 km'],
    [3000, 'en', '3 km'],
    [6000, 'tr', '6 km'],
    [500, 'en', '500 m'],
    [2000, 'en', '2 km'],
  ] as const)('shows %s metres in %s as %s', (metres, locale, expected) => {
    expect(formatDistance(metres, locale).normalize('NFKC')).toBe(expected);
  });
});

describe('formatTimeLimit', () => {
  const english = { hour: 'h', minute: 'min', second: 's' };
  const turkish = { hour: 'sa', minute: 'dk', second: 'sn' };
  const nb = '\u00a0';

  it.each([
    [4500, `1${nb}h 15${nb}min`, `1${nb}sa 15${nb}dk`],
    [9000, `2${nb}h 30${nb}min`, `2${nb}sa 30${nb}dk`],
    [14400, `4${nb}h`, `4${nb}sa`],
    [3600, `1${nb}h`, `1${nb}sa`],
    [2700, `45${nb}min`, `45${nb}dk`],
  ])('shows %s seconds as whole hours and minutes without empty units', (seconds, en, tr) => {
    expect(formatTimeLimit(seconds, english)).toBe(en);
    expect(formatTimeLimit(seconds, turkish)).toBe(tr);
  });

  it.each([
    [3661, `1${nb}h 1${nb}min 1${nb}s`, `1${nb}sa 1${nb}dk 1${nb}sn`],
    [4530, `1${nb}h 15${nb}min 30${nb}s`, `1${nb}sa 15${nb}dk 30${nb}sn`],
    [3630, `1${nb}h 30${nb}s`, `1${nb}sa 30${nb}sn`],
    [90, `1${nb}min 30${nb}s`, `1${nb}dk 30${nb}sn`],
    [59, `59${nb}s`, `59${nb}sn`],
  ])('shows the seconds of %s seconds when there are some', (seconds, en, tr) => {
    expect(formatTimeLimit(seconds, english)).toBe(en);
    expect(formatTimeLimit(seconds, turkish)).toBe(tr);
  });

  it('takes the unit words from the caller, never from the formatter', () => {
    expect(formatTimeLimit(4500, { hour: 'x', minute: 'y', second: 'z' })).toBe(`1${nb}x 15${nb}y`);
  });

  it('keeps a number and its unit together with a non-breaking space', () => {
    expect(formatTimeLimit(4500, english)).not.toMatch(/\d (h|min)/);
  });

  it('shows zero as zero seconds', () => {
    expect(formatTimeLimit(0, english)).toBe(`0${nb}s`);
  });
});
