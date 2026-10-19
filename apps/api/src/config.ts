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

export const defaultDatabasePath = 'data/lagoon.db';

export function parseDatabasePath(value: string | undefined): string {
  if (value === undefined || value === '') return defaultDatabasePath;
  if (value.trim() === '') {
    throw new Error(
      `Invalid DATABASE_PATH ${JSON.stringify(value)}: expected a file path or :memory:`,
    );
  }
  return value;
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

const minimumSecretLength = 32;

export function parseJwtSecret(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value.length < minimumSecretLength) {
    throw new Error(`Invalid JWT_SECRET: expected at least ${minimumSecretLength} characters`);
  }
  return value;
}

export function parseTrustProxy(value: string | undefined): boolean {
  if (value === undefined || value === '' || value === '0') return false;
  if (value === '1') return true;
  throw new Error(`Invalid TRUST_PROXY ${JSON.stringify(value)}: expected 1, or leave it unset`);
}

function isPlainOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value;
  } catch {
    return false;
  }
}

export function parseAllowedOrigins(value: string | undefined): string[] {
  if (value === undefined || value === '') return [];
  const origins = value.split(',').map((origin) => origin.trim());
  const bad = origins.find((origin) => !isPlainOrigin(origin));
  if (bad !== undefined) {
    throw new Error(
      `Invalid ALLOWED_ORIGINS ${JSON.stringify(bad)}: expected origins such as http://localhost:3001, separated by commas`,
    );
  }
  return origins;
}

export interface OAuthSettings {
  authorizeUrl: string;
  tokenUrl: string;
  userUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  organizerLogins: string[];
}

const oauthUrlSettings = {
  OAUTH_AUTHORIZE_URL: 'authorizeUrl',
  OAUTH_TOKEN_URL: 'tokenUrl',
  OAUTH_USER_URL: 'userUrl',
  OAUTH_REDIRECT_URI: 'redirectUri',
} as const;

function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseOAuth(env: Record<string, string | undefined>): OAuthSettings | undefined {
  const required = [...Object.keys(oauthUrlSettings), 'OAUTH_CLIENT_ID', 'OAUTH_CLIENT_SECRET'];
  const present = required.filter((name) => env[name] !== undefined && env[name] !== '');
  if (present.length === 0) return undefined;
  const missing = required.filter((name) => !present.includes(name));
  if (missing.length > 0)
    throw new Error(`Incomplete OAuth settings: also set ${missing.join(', ')}`);
  for (const name of Object.keys(oauthUrlSettings)) {
    if (!isWebUrl(env[name] ?? '')) {
      throw new Error(`Invalid ${name}: expected an http or https URL`);
    }
  }
  return {
    authorizeUrl: env['OAUTH_AUTHORIZE_URL'] ?? '',
    tokenUrl: env['OAUTH_TOKEN_URL'] ?? '',
    userUrl: env['OAUTH_USER_URL'] ?? '',
    clientId: env['OAUTH_CLIENT_ID'] ?? '',
    clientSecret: env['OAUTH_CLIENT_SECRET'] ?? '',
    redirectUri: env['OAUTH_REDIRECT_URI'] ?? '',
    organizerLogins: (env['ORGANIZER_LOGINS'] ?? '')
      .split(',')
      .map((login) => login.trim().toLowerCase())
      .filter(Boolean),
  };
}

export function parseAuthSecret(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value.length < minimumSecretLength) {
    throw new Error(
      `Invalid BETTER_AUTH_SECRET: expected at least ${minimumSecretLength} characters`,
    );
  }
  return value;
}

export function parseAuthBaseUrl(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (!isPlainOrigin(value)) {
    throw new Error(
      `Invalid AUTH_BASE_URL ${JSON.stringify(value)}: expected an origin such as http://localhost:3001`,
    );
  }
  return value;
}

export function parseDemoProviderLogins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((login) => login.trim())
    .filter(Boolean);
}

export const defaultLiveMaxConnections = 50;
export const defaultLiveMaxPerClient = 3;
const maxLiveLimit = 10_000;

export function parseLiveLimit(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const limit = /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!(limit >= 1 && limit <= maxLiveLimit)) {
    throw new Error(
      `Invalid ${name} ${JSON.stringify(value)}: expected a whole number from 1 to ${maxLiveLimit}`,
    );
  }
  return limit;
}

export interface LiveLimits {
  maxConnections: number;
  maxPerClient: number;
}

export interface ListenConfig {
  host: string;
  port: number;
  now?: Date;
  delayMs: number;
  jwtSecret?: string;
  trustProxy: boolean;
  allowedOrigins: string[];
  live: LiveLimits;
  databasePath: string;
  oauth?: OAuthSettings;
  authSecret?: string;
  authBaseUrl?: string;
  demoProviderLogins?: string[];
}

export function requireJwtSecret(config: ListenConfig): ListenConfig {
  if (config.jwtSecret === undefined) throw new Error('JWT_SECRET is required');
  return config;
}

export function readConfig(env: Record<string, string | undefined>): ListenConfig {
  parseTestControls(env.TEST_CONTROLS);
  requireTestControls(env);
  const now = parseNow(env.NOW);
  const jwtSecret = parseJwtSecret(env.JWT_SECRET);
  const oauth = parseOAuth(env);
  const authSecret = parseAuthSecret(env.BETTER_AUTH_SECRET);
  const authBaseUrl = parseAuthBaseUrl(env.AUTH_BASE_URL);
  const demoProviderLogins = parseDemoProviderLogins(env.FAKE_OAUTH_LOGINS);
  if (oauth === undefined && demoProviderLogins.length > 0) {
    throw new Error('FAKE_OAUTH_LOGINS needs the OAUTH_* settings');
  }
  if (oauth === undefined && (authSecret !== undefined || authBaseUrl !== undefined)) {
    throw new Error(
      'Incomplete OAuth settings: BETTER_AUTH_SECRET and AUTH_BASE_URL need the OAUTH_* settings',
    );
  }
  if (authSecret !== undefined && authSecret === jwtSecret) {
    throw new Error('Invalid BETTER_AUTH_SECRET: BETTER_AUTH_SECRET must differ from JWT_SECRET');
  }
  if (oauth !== undefined) {
    const missing = [
      ...(authSecret === undefined ? ['BETTER_AUTH_SECRET'] : []),
      ...(authBaseUrl === undefined ? ['AUTH_BASE_URL'] : []),
    ];
    if (missing.length > 0) {
      throw new Error(`Incomplete OAuth settings: also set ${missing.join(', ')}`);
    }
  }
  return {
    host: parseHost(env.HOST),
    port: parsePort(env.PORT),
    ...(now === undefined ? {} : { now }),
    delayMs: parseDelayMs(env.TEST_API_DELAY_MS),
    ...(jwtSecret === undefined ? {} : { jwtSecret }),
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    allowedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS),
    live: {
      maxConnections: parseLiveLimit(
        'LIVE_MAX_CONNECTIONS',
        env.LIVE_MAX_CONNECTIONS,
        defaultLiveMaxConnections,
      ),
      maxPerClient: parseLiveLimit(
        'LIVE_MAX_PER_CLIENT',
        env.LIVE_MAX_PER_CLIENT,
        defaultLiveMaxPerClient,
      ),
    },
    databasePath: parseDatabasePath(env.DATABASE_PATH),
    ...(oauth === undefined ? {} : { oauth }),
    ...(authSecret === undefined ? {} : { authSecret }),
    ...(authBaseUrl === undefined ? {} : { authBaseUrl }),
    ...(demoProviderLogins.length === 0 ? {} : { demoProviderLogins }),
  };
}
