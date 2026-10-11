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

export function zonedInstant(date: string, time: string, timeZone: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const localAsUtc = Date.UTC(year ?? 0, (month ?? 1) - 1, day, hour, minute);
  const firstGuess = offsetMinutes(localAsUtc, timeZone);
  const offset = offsetMinutes(localAsUtc - firstGuess * 60000, timeZone);
  return `${date}T${time}:00${formatOffset(offset)}`;
}
