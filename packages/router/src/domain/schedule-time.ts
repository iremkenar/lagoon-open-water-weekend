const offsetParts = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;

function offsetMinutes(utcMillis: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(utcMillis));
  const [year, month, day, hour, minute, second] = offsetParts.map((type) =>
    Number(parts.find((part) => part.type === type)?.value),
  );
  const localAsUtc = Date.UTC(year ?? 0, (month ?? 1) - 1, day, hour, minute, second);
  return Math.round((localAsUtc - Math.floor(utcMillis / 1000) * 1000) / 60000);
}

function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const absolute = Math.abs(minutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, '0');
  const rest = String(absolute % 60).padStart(2, '0');
  return `${sign}${hours}:${rest}`;
}

const dayMillis = 24 * 60 * 60 * 1000;

function assertCalendarDate(date: string): void {
  const matches = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const [year, month, day] = (matches?.slice(1) ?? []).map(Number);
  const real =
    matches !== null &&
    new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day)).toISOString().slice(0, 10) === date;
  if (!real) throw new RangeError(`${JSON.stringify(date)} is not a calendar date`);
}

function assertClockTime(time: string): void {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new RangeError(`${JSON.stringify(time)} is not a time between 00:00 and 23:59`);
  }
}

export function zonedInstant(date: string, time: string, timeZone: string): string {
  assertCalendarDate(date);
  assertClockTime(time);
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const localAsUtc = Date.UTC(year ?? 0, (month ?? 1) - 1, day, hour, minute);
  const candidates = new Set([
    offsetMinutes(localAsUtc - dayMillis, timeZone),
    offsetMinutes(localAsUtc + dayMillis, timeZone),
  ]);
  const valid = [...candidates].filter(
    (offset) => offsetMinutes(localAsUtc - offset * 60000, timeZone) === offset,
  );
  if (valid.length === 0) {
    throw new RangeError(
      `${date} ${time} does not exist in ${timeZone} because the clocks move forward`,
    );
  }
  if (valid.length > 1) {
    throw new RangeError(
      `${date} ${time} is ambiguous in ${timeZone} because the clocks move back`,
    );
  }
  return `${date}T${time}:00${formatOffset(valid[0] ?? 0)}`;
}
