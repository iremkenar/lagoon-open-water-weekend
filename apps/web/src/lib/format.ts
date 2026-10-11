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

export function formatDateRange(first: string, last: string, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatRange(calendarDate(first), calendarDate(last));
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
