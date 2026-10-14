export const defaultPort = 4000;

export function parsePort(value: string | undefined): number {
  if (value === undefined || value === '') return defaultPort;
  if (!/^\d+$/.test(value))
    throw new Error(`Invalid PORT ${JSON.stringify(value)}: expected a whole number`);
  const port = Number(value);
  if (port > 65535) throw new Error(`Invalid PORT ${JSON.stringify(value)}: expected 0 to 65535`);
  return port;
}

export const defaultHost = '127.0.0.1';

export function parseHost(value: string | undefined): string {
  if (value === undefined || value === '') return defaultHost;
  if (/\s/.test(value))
    throw new Error(`Invalid HOST ${JSON.stringify(value)}: expected an address or name`);
  return value;
}

const nowPattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isCalendarMoment(match: RegExpExecArray): boolean {
  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0));
  const roundTrip = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day, hour, minute, second));
  return (
    roundTrip.getUTCMonth() === (month ?? 1) - 1 &&
    roundTrip.getUTCDate() === day &&
    roundTrip.getUTCHours() === hour &&
    roundTrip.getUTCMinutes() === minute
  );
}

export function parseNow(value: string | undefined): Date | undefined {
  if (value === undefined || value === '') return undefined;
  const match = nowPattern.exec(value);
  const moment = new Date(value);
  if (match === null || !isCalendarMoment(match) || Number.isNaN(moment.getTime())) {
    throw new Error(
      `Invalid NOW ${JSON.stringify(value)}: expected a date and time with a UTC offset, such as 2027-05-29T09:00:00+03:00`,
    );
  }
  return moment;
}

export const maxDelayMs = 10_000;

export function parseDelayMs(value: string | undefined): number {
  if (value === undefined || value === '') return 0;
  const delay = /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!(delay <= maxDelayMs)) {
    throw new Error(
      `Invalid TEST_API_DELAY_MS ${JSON.stringify(value)}: expected a whole number of milliseconds from 0 to ${maxDelayMs}`,
    );
  }
  return delay;
}

export function parseTestControls(value: string | undefined): boolean {
  if (value === undefined || value === '' || value === '0') return false;
  if (value === '1') return true;
  throw new Error(`Invalid TEST_CONTROLS ${JSON.stringify(value)}: expected 1, or leave it unset`);
}

function requireTestControls(env: Record<string, string | undefined>): void {
  const set = [
    ...(env.NOW ? ['NOW'] : []),
    ...(env.TEST_API_DELAY_MS ? ['TEST_API_DELAY_MS'] : []),
  ];
  if (set.length > 0 && !parseTestControls(env.TEST_CONTROLS)) {
    throw new Error(`${set.join(' and ')} ${set.length > 1 ? 'need' : 'needs'} TEST_CONTROLS=1`);
  }
}

export function parseOperatorToken(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (/\s/.test(value)) throw new Error('Invalid OPERATOR_TOKEN: expected no whitespace');
  return value;
}

export interface ListenConfig {
  host: string;
  port: number;
  now?: Date;
  delayMs: number;
  operatorToken?: string;
}

export function readConfig(env: Record<string, string | undefined>): ListenConfig {
  parseTestControls(env.TEST_CONTROLS);
  requireTestControls(env);
  const now = parseNow(env.NOW);
  const operatorToken = parseOperatorToken(env.OPERATOR_TOKEN);
  return {
    host: parseHost(env.HOST),
    port: parsePort(env.PORT),
    ...(now === undefined ? {} : { now }),
    delayMs: parseDelayMs(env.TEST_API_DELAY_MS),
    ...(operatorToken === undefined ? {} : { operatorToken }),
  };
}
