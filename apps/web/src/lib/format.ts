export type SiteLocale = 'tr' | 'en';

const intlLocale: Record<SiteLocale, string> = { tr: 'tr-TR', en: 'en-GB' };

export function offsetLabel(instant: string): string {
  const match = /([+-])(\d{2}):(\d{2})$/.exec(instant);
  if (match === null) return 'UTC';
  const [, sign, hours, minutes] = match;
  const wholeHours = Number(hours);
  if (wholeHours === 0 && minutes === '00') return 'UTC';
  return `UTC${sign}${wholeHours}${minutes === '00' ? '' : `:${minutes}`}`;
}

export function formatTime(instant: string, timeZone: string, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instant));
}

export function formatMoment(instant: string, timeZone: string, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instant));
}

function calendarDate(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

export function formatDay(date: string, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(calendarDate(date));
}

const rangeDash = '\u2013';

function dateParts(date: string, locale: SiteLocale) {
  const moment = calendarDate(date);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intlLocale[locale], { timeZone: 'UTC', ...options }).format(moment);
  return {
    year: part({ year: 'numeric' }),
    month: part({ month: 'long' }),
    day: part({ day: 'numeric' }),
  };
}

export function formatDateRange(first: string, last: string, locale: SiteLocale): string {
  const from = dateParts(first, locale);
  const to = dateParts(last, locale);
  if (first === last) return `${from.day} ${from.month} ${from.year}`;
  if (first.slice(0, 7) === last.slice(0, 7)) {
    return `${from.day}${rangeDash}${to.day} ${from.month} ${from.year}`;
  }
  if (first.slice(0, 4) === last.slice(0, 4)) {
    return `${from.day} ${from.month} ${rangeDash} ${to.day} ${to.month} ${to.year}`;
  }
  return `${from.day} ${from.month} ${from.year} ${rangeDash} ${to.day} ${to.month} ${to.year}`;
}

export function formatDistance(metres: number, locale: SiteLocale): string {
  const kilometres = metres >= 1000;
  return new Intl.NumberFormat(intlLocale[locale], {
    style: 'unit',
    unit: kilometres ? 'kilometer' : 'meter',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(kilometres ? metres / 1000 : metres);
}

export interface DurationUnits {
  hour: string;
  minute: string;
  second: string;
}

export function formatTimeLimit(totalSeconds: number, units: DurationUnits): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [
    hours > 0 ? `${hours}\u00a0${units.hour}` : '',
    minutes > 0 ? `${minutes}\u00a0${units.minute}` : '',
    seconds > 0 ? `${seconds}\u00a0${units.second}` : '',
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : `0\u00a0${units.second}`;
}

function clock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

export function formatFinishTime(totalSeconds: number): string {
  return clock(totalSeconds);
}

export function formatBehind(secondsBehind: number): string | null {
  return secondsBehind === 0 ? null : `+${clock(secondsBehind)}`;
}
