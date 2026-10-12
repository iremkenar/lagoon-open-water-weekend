import { describe, expect, it, vi } from 'vitest';
import {
  formatDateRange,
  formatDay,
  formatBehind,
  formatDistance,
  formatFinishTime,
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
  const cases = [
    ['inside one month', '2027-05-28', '2027-05-30', '28–30 May 2027', '28–30 Mayıs 2027'],
    [
      'across two months',
      '2027-05-28',
      '2027-06-02',
      '28 May – 2 June 2027',
      '28 Mayıs – 2 Haziran 2027',
    ],
    [
      'across two years',
      '2027-12-28',
      '2028-01-02',
      '28 December 2027 – 2 January 2028',
      '28 Aralık 2027 – 2 Ocak 2028',
    ],
    ['a single day', '2027-05-28', '2027-05-28', '28 May 2027', '28 Mayıs 2027'],
  ] as const;

  it.each(cases)('shows a range %s with our own joining rules', (_label, first, last, en, tr) => {
    expect(formatDateRange(first, last, 'en')).toBe(en);
    expect(formatDateRange(first, last, 'tr')).toBe(tr);
  });

  it('joins a range inside one month with an en dash and no spaces', () => {
    expect(formatDateRange('2027-05-28', '2027-05-30', 'en')).toBe('28\u201330 May 2027');
  });

  it('joins a longer range with an en dash and a space on each side', () => {
    expect(formatDateRange('2027-05-28', '2027-06-02', 'en')).toContain(' \u2013 ');
  });

  it('does not depend on the range patterns of the Intl data in the Node build', () => {
    const spaced = vi
      .spyOn(Intl.DateTimeFormat.prototype, 'formatRange')
      .mockReturnValue('28 \u2013 30 May 2027');
    try {
      expect(formatDateRange('2027-05-28', '2027-05-30', 'en')).toBe('28\u201330 May 2027');
      expect(formatDateRange('2027-05-28', '2027-05-30', 'tr')).toBe('28\u201330 Mayıs 2027');
      expect(formatDateRange('2027-05-28', '2027-06-02', 'en')).toBe('28 May \u2013 2 June 2027');
      expect(spaced).not.toHaveBeenCalled();
    } finally {
      spaced.mockRestore();
    }
  });

  it('reads the dates as calendar dates, so the zone of the machine never shifts a day', () => {
    expect(formatDateRange('2027-05-01', '2027-05-03', 'en')).toBe('1\u20133 May 2027');
    expect(formatDateRange('2027-12-31', '2028-01-01', 'tr')).toBe(
      '31 Aralık 2027 \u2013 1 Ocak 2028',
    );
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

describe('formatFinishTime', () => {
  it.each([
    [0, '0:00'],
    [59, '0:59'],
    [1500, '25:00'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [7000, '1:56:40'],
    [36000, '10:00:00'],
  ])('shows %i seconds as %s', (seconds, expected) => {
    expect(formatFinishTime(seconds)).toBe(expected);
  });
});

describe('formatBehind', () => {
  it.each([
    [1, '+0:01'],
    [60, '+1:00'],
    [3599, '+59:59'],
    [3600, '+1:00:00'],
    [4000, '+1:06:40'],
  ])('shows %i seconds behind as %s', (seconds, expected) => {
    expect(formatBehind(seconds)).toBe(expected);
  });

  it('shows nothing for the winner time', () => {
    expect(formatBehind(0)).toBeNull();
  });
});
