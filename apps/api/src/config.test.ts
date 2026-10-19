import { describe, expect, it } from 'vitest';
import {
  defaultHost,
  defaultPort,
  maxDelayMs,
  parseDelayMs,
  parseHost,
  parseLiveLimit,
  defaultLiveMaxConnections,
  defaultLiveMaxPerClient,
  parseNow,
  parseDatabasePath,
  parsePort,
  parseTestControls,
  readConfig,
  requireJwtSecret,
  parseAllowedOrigins,
  parseJwtSecret,
  parseOAuth,
  parseAuthSecret,
  parseAuthBaseUrl,
  parseTrustProxy,
  parseDemoProviderLogins,
} from './config';

describe('parsePort', () => {
  it('uses the default when the value is missing or empty', () => {
    expect(parsePort(undefined)).toBe(defaultPort);
    expect(parsePort('')).toBe(defaultPort);
  });

  it('accepts whole numbers from 0 to 65535', () => {
    expect(parsePort('0')).toBe(0);
    expect(parsePort('4001')).toBe(4001);
    expect(parsePort('65535')).toBe(65535);
  });

  it.each(['abc', '40x0', '-1', '4000.5', ' 4000', '65536', '99999'])('rejects "%s"', (value) => {
    expect(() => parsePort(value)).toThrow('Invalid PORT');
  });
});

describe('parseHost', () => {
  it('binds to the loopback address by default', () => {
    expect(defaultHost).toBe('127.0.0.1');
    expect(parseHost(undefined)).toBe('127.0.0.1');
    expect(parseHost('')).toBe('127.0.0.1');
  });

  it('accepts an override such as 0.0.0.0 or a name', () => {
    expect(parseHost('0.0.0.0')).toBe('0.0.0.0');
    expect(parseHost('::1')).toBe('::1');
    expect(parseHost('localhost')).toBe('localhost');
  });

  it('rejects a value with whitespace', () => {
    expect(() => parseHost('127.0.0.1 ')).toThrow('Invalid HOST');
  });
});

describe('readConfig', () => {
  it('uses 127.0.0.1:4000 when nothing is set', () => {
    expect(readConfig({})).toEqual({
      host: '127.0.0.1',
      port: 4000,
      delayMs: 0,
      trustProxy: false,
      allowedOrigins: [],
      live: { maxConnections: 50, maxPerClient: 3 },
      databasePath: 'data/lagoon.db',
    });
  });

  it('reads HOST and PORT from the environment', () => {
    expect(readConfig({ HOST: '0.0.0.0', PORT: '4100' })).toEqual({
      host: '0.0.0.0',
      port: 4100,
      delayMs: 0,
      trustProxy: false,
      allowedOrigins: [],
      live: { maxConnections: 50, maxPerClient: 3 },
      databasePath: 'data/lagoon.db',
    });
  });

  it('reads the live connection limits', () => {
    expect(readConfig({ LIVE_MAX_CONNECTIONS: '10', LIVE_MAX_PER_CLIENT: '2' }).live).toEqual({
      maxConnections: 10,
      maxPerClient: 2,
    });
  });
});

describe('parseLiveLimit', () => {
  it('uses the fallback when the value is missing or empty', () => {
    expect(parseLiveLimit('LIVE_MAX_CONNECTIONS', undefined, 50)).toBe(50);
    expect(parseLiveLimit('LIVE_MAX_CONNECTIONS', '', 50)).toBe(50);
  });

  it('accepts whole numbers from 1 to 10000', () => {
    expect(parseLiveLimit('LIVE_MAX_CONNECTIONS', '1', 50)).toBe(1);
    expect(parseLiveLimit('LIVE_MAX_CONNECTIONS', '10000', 50)).toBe(10000);
  });

  it.each(['0', '-1', '1.5', 'many', '10001', ' 5'])('rejects %s', (value) => {
    expect(() => parseLiveLimit('LIVE_MAX_PER_CLIENT', value, 3)).toThrow(
      `Invalid LIVE_MAX_PER_CLIENT ${JSON.stringify(value)}: expected a whole number from 1 to 10000`,
    );
  });

  it('has defaults of 50 connections and 3 per client', () => {
    expect([defaultLiveMaxConnections, defaultLiveMaxPerClient]).toEqual([50, 3]);
  });
});

describe('parseNow', () => {
  it('means the real clock when the value is missing or empty', () => {
    expect(parseNow(undefined)).toBeUndefined();
    expect(parseNow('')).toBeUndefined();
  });

  it('accepts a moment with a UTC offset', () => {
    expect(parseNow('2027-05-29T09:00:00+03:00')?.toISOString()).toBe('2027-05-29T06:00:00.000Z');
    expect(parseNow('2027-05-29T06:00:00Z')?.toISOString()).toBe('2027-05-29T06:00:00.000Z');
  });

  it.each([
    'tomorrow',
    '2027-05-29',
    '2027-05-29T09:00:00',
    '2027-13-45T00:00:00Z',
    '2027-02-30T00:00:00Z',
    '2027-05-29T24:00:00Z',
    '2027-05-29T12:60:00Z',
  ])('rejects "%s"', (value) => {
    expect(() => parseNow(value)).toThrow('Invalid NOW');
  });
});

describe('parseDelayMs', () => {
  it('is off by default', () => {
    expect(parseDelayMs(undefined)).toBe(0);
    expect(parseDelayMs('')).toBe(0);
  });

  it('accepts whole milliseconds up to the maximum', () => {
    expect(parseDelayMs('750')).toBe(750);
    expect(parseDelayMs(String(maxDelayMs))).toBe(maxDelayMs);
  });

  it.each(['abc', '-5', '1.5', String(maxDelayMs + 1)])('rejects "%s"', (value) => {
    expect(() => parseDelayMs(value)).toThrow('Invalid TEST_API_DELAY_MS');
  });
});

describe('parseTestControls', () => {
  it('is off unless the value is exactly 1', () => {
    expect(parseTestControls(undefined)).toBe(false);
    expect(parseTestControls('')).toBe(false);
    expect(parseTestControls('0')).toBe(false);
    expect(parseTestControls('1')).toBe(true);
  });

  it.each(['yes', 'true', '2', ' 1'])('rejects "%s"', (value) => {
    expect(() => parseTestControls(value)).toThrow('Invalid TEST_CONTROLS');
  });
});

describe('readConfig test settings', () => {
  const enabled = { TEST_CONTROLS: '1' };

  it('reads the clock and the delay when test controls are on', () => {
    const config = readConfig({
      ...enabled,
      NOW: '2027-05-29T09:00:00+03:00',
      TEST_API_DELAY_MS: '300',
    });
    expect(config.now?.toISOString()).toBe('2027-05-29T06:00:00.000Z');
    expect(config.delayMs).toBe(300);
  });

  it('uses the real clock and no delay when nothing is set', () => {
    const config = readConfig({});
    expect(config.now).toBeUndefined();
    expect(config.delayMs).toBe(0);
  });

  it('accepts test controls on their own', () => {
    expect(readConfig(enabled)).toEqual({
      host: '127.0.0.1',
      port: 4000,
      delayMs: 0,
      trustProxy: false,
      allowedOrigins: [],
      live: { maxConnections: 50, maxPerClient: 3 },
      databasePath: 'data/lagoon.db',
    });
  });

  it.each([
    ['NOW', { NOW: '2027-05-29T09:00:00+03:00' }],
    ['TEST_API_DELAY_MS', { TEST_API_DELAY_MS: '300' }],
  ])('refuses %s without test controls', (name, env) => {
    expect(() => readConfig(env)).toThrow(`${name} needs TEST_CONTROLS=1`);
    expect(() => readConfig({ ...env, TEST_CONTROLS: '0' })).toThrow(
      `${name} needs TEST_CONTROLS=1`,
    );
  });

  it('names both settings when both are set without test controls', () => {
    expect(() =>
      readConfig({ NOW: '2027-05-29T09:00:00+03:00', TEST_API_DELAY_MS: '300' }),
    ).toThrow('NOW and TEST_API_DELAY_MS need TEST_CONTROLS=1');
  });

  it('ignores empty values of the test settings', () => {
    expect(readConfig({ NOW: '', TEST_API_DELAY_MS: '' })).toEqual({
      host: '127.0.0.1',
      port: 4000,
      delayMs: 0,
      trustProxy: false,
      allowedOrigins: [],
      live: { maxConnections: 50, maxPerClient: 3 },
      databasePath: 'data/lagoon.db',
    });
  });
});

describe('start-up messages stay on one line', () => {
  const hostile = '1\nsecond line\r\nthird';

  it.each([
    ['NOW', () => parseNow(hostile)],
    ['TEST_API_DELAY_MS', () => parseDelayMs(hostile)],
    ['TEST_CONTROLS', () => parseTestControls(hostile)],
    ['the TEST_CONTROLS requirement', () => readConfig({ TEST_CONTROLS: hostile })],
  ])('for an invalid value of %s', (_name, run) => {
    let message = '';
    try {
      run();
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).not.toBe('');
    expect(message).not.toMatch(/[\r\n]/);
  });
});

describe('parseJwtSecret', () => {
  const longEnough = 'fake-test-secret-fake-test-secret';

  it('is absent when unset or empty', () => {
    expect(parseJwtSecret(undefined)).toBeUndefined();
    expect(parseJwtSecret('')).toBeUndefined();
  });

  it('returns a secret of at least 32 characters as it is', () => {
    expect(parseJwtSecret(longEnough)).toBe(longEnough);
  });

  it('rejects a short secret without printing it', () => {
    expect(() => parseJwtSecret('too-short-fake')).toThrow(
      'Invalid JWT_SECRET: expected at least 32 characters',
    );
  });
});

describe('parseTrustProxy', () => {
  it('is off when unset, empty or 0', () => {
    expect(parseTrustProxy(undefined)).toBe(false);
    expect(parseTrustProxy('')).toBe(false);
    expect(parseTrustProxy('0')).toBe(false);
  });

  it('is on for 1', () => {
    expect(parseTrustProxy('1')).toBe(true);
  });

  it('rejects any other value', () => {
    expect(() => parseTrustProxy('yes')).toThrow('Invalid TRUST_PROXY');
  });
});

describe('parseAllowedOrigins', () => {
  it('is empty when unset or empty', () => {
    expect(parseAllowedOrigins(undefined)).toEqual([]);
    expect(parseAllowedOrigins('')).toEqual([]);
  });

  it('splits a comma separated list of origins', () => {
    expect(parseAllowedOrigins('http://localhost:3001, https://cms.example')).toEqual([
      'http://localhost:3001',
      'https://cms.example',
    ]);
  });

  it.each(['localhost:3001', 'http://localhost:3001/path', 'ftp://cms.example', 'http://a.test/'])(
    'rejects "%s", which is not a plain http or https origin',
    (value) => {
      expect(() => parseAllowedOrigins(value)).toThrow('Invalid ALLOWED_ORIGINS');
    },
  );
});

describe('readConfig sessions', () => {
  it('reads the secret, the proxy setting and the origins from the environment', () => {
    const config = readConfig({
      JWT_SECRET: 'fake-test-secret-fake-test-secret',
      TRUST_PROXY: '1',
      ALLOWED_ORIGINS: 'http://localhost:3001',
    });
    expect(config.jwtSecret).toBe('fake-test-secret-fake-test-secret');
    expect(config.trustProxy).toBe(true);
    expect(config.allowedOrigins).toEqual(['http://localhost:3001']);
  });

  it('defaults to no secret, no trusted proxy and no origins', () => {
    const config = readConfig({});
    expect('jwtSecret' in config).toBe(false);
    expect(config.trustProxy).toBe(false);
    expect(config.allowedOrigins).toEqual([]);
  });
});

describe('requireJwtSecret', () => {
  it('returns the configuration when a secret is set', () => {
    const config = readConfig({ JWT_SECRET: 'fake-test-secret-fake-test-secret' });
    expect(requireJwtSecret(config)).toBe(config);
  });

  it('refuses to start without a secret', () => {
    expect(() => requireJwtSecret(readConfig({}))).toThrow('JWT_SECRET is required');
  });
});

describe('parseOAuth', () => {
  const complete = {
    OAUTH_AUTHORIZE_URL: 'http://127.0.0.1:4010/authorize',
    OAUTH_TOKEN_URL: 'http://127.0.0.1:4010/token',
    OAUTH_USER_URL: 'http://127.0.0.1:4010/user',
    OAUTH_CLIENT_ID: 'fake-client-id',
    OAUTH_CLIENT_SECRET: 'fake-client-secret',
    OAUTH_REDIRECT_URI: 'http://localhost:3001/auth/callback/provider',
    ORGANIZER_LOGINS: 'Test-Organizer, other-login',
  };

  it('is absent when no OAuth setting is present', () => {
    expect(parseOAuth({})).toBeUndefined();
  });

  it('reads every setting and lowercases the allowlist', () => {
    expect(parseOAuth(complete)).toEqual({
      authorizeUrl: complete.OAUTH_AUTHORIZE_URL,
      tokenUrl: complete.OAUTH_TOKEN_URL,
      userUrl: complete.OAUTH_USER_URL,
      clientId: 'fake-client-id',
      clientSecret: 'fake-client-secret',
      redirectUri: complete.OAUTH_REDIRECT_URI,
      organizerLogins: ['test-organizer', 'other-login'],
    });
  });

  it('allows nobody when the allowlist is empty', () => {
    expect(parseOAuth({ ...complete, ORGANIZER_LOGINS: '' })?.organizerLogins).toEqual([]);
  });

  it('names the missing settings without printing any value', () => {
    const partial: Record<string, string> = { ...complete };
    delete partial['OAUTH_CLIENT_SECRET'];
    expect(() => parseOAuth(partial)).toThrow('OAUTH_CLIENT_SECRET');
  });

  it('rejects a URL that is not http or https', () => {
    expect(() => parseOAuth({ ...complete, OAUTH_TOKEN_URL: 'ftp://x.test/token' })).toThrow(
      'Invalid OAUTH_TOKEN_URL',
    );
  });

  it('is carried by readConfig', () => {
    const config = readConfig({
      ...complete,
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      AUTH_BASE_URL: 'http://localhost:3001',
    });
    expect(config.oauth?.clientId).toBe('fake-client-id');
    expect('oauth' in readConfig({})).toBe(false);
  });
});

describe('parseAuthSecret', () => {
  it('is absent when unset or empty', () => {
    expect(parseAuthSecret(undefined)).toBeUndefined();
    expect(parseAuthSecret('')).toBeUndefined();
  });

  it('accepts 32 characters and refuses fewer without printing the value', () => {
    expect(parseAuthSecret('a'.repeat(32))).toBe('a'.repeat(32));
    expect(() => parseAuthSecret('short-secret')).toThrow(
      'Invalid BETTER_AUTH_SECRET: expected at least 32 characters',
    );
  });
});

describe('parseAuthBaseUrl', () => {
  it('is absent when unset', () => {
    expect(parseAuthBaseUrl(undefined)).toBeUndefined();
  });

  it('keeps the origin of an http or https address', () => {
    expect(parseAuthBaseUrl('http://localhost:3001')).toBe('http://localhost:3001');
  });

  it('refuses a path, another scheme and text that is not an address', () => {
    for (const value of ['http://localhost:3001/auth', 'ftp://x.test', 'not an address']) {
      expect(() => parseAuthBaseUrl(value)).toThrow('Invalid AUTH_BASE_URL');
    }
  });
});

describe('sign-in settings in readConfig', () => {
  const oauth = {
    OAUTH_AUTHORIZE_URL: 'http://127.0.0.1:4010/authorize',
    OAUTH_TOKEN_URL: 'http://127.0.0.1:4010/token',
    OAUTH_USER_URL: 'http://127.0.0.1:4010/user',
    OAUTH_CLIENT_ID: 'fake-client-id',
    OAUTH_CLIENT_SECRET: 'fake-client-secret',
    OAUTH_REDIRECT_URI: 'http://localhost:3001/auth/callback/provider',
  };

  it('needs the auth secret and base URL once a provider is configured', () => {
    expect(() => readConfig(oauth)).toThrow('BETTER_AUTH_SECRET');
    expect(() => readConfig({ ...oauth, BETTER_AUTH_SECRET: 'a'.repeat(32) })).toThrow(
      'AUTH_BASE_URL',
    );
  });

  it('carries both when they are set', () => {
    const config = readConfig({
      ...oauth,
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      AUTH_BASE_URL: 'http://localhost:3001',
    });
    expect(config.authSecret).toBe('a'.repeat(32));
    expect(config.authBaseUrl).toBe('http://localhost:3001');
  });

  it('refuses the auth settings without a provider', () => {
    expect(() => readConfig({ BETTER_AUTH_SECRET: 'a'.repeat(32) })).toThrow(
      'Incomplete OAuth settings',
    );
    expect(() => readConfig({ AUTH_BASE_URL: 'http://localhost:3001' })).toThrow(
      'Incomplete OAuth settings',
    );
  });

  it('refuses one secret for both the access token and the session', () => {
    expect(() =>
      readConfig({
        ...oauth,
        JWT_SECRET: 'a'.repeat(32),
        BETTER_AUTH_SECRET: 'a'.repeat(32),
        AUTH_BASE_URL: 'http://localhost:3001',
      }),
    ).toThrow('BETTER_AUTH_SECRET must differ from JWT_SECRET');
  });

  it('leaves them out when no provider is configured', () => {
    expect('authSecret' in readConfig({})).toBe(false);
  });
});

describe('parseDatabasePath', () => {
  it('uses data/lagoon.db when nothing is set', () => {
    expect(parseDatabasePath(undefined)).toBe('data/lagoon.db');
    expect(parseDatabasePath('')).toBe('data/lagoon.db');
  });

  it('accepts a file path and the in-memory name', () => {
    expect(parseDatabasePath('/var/lagoon/race.db')).toBe('/var/lagoon/race.db');
    expect(parseDatabasePath(':memory:')).toBe(':memory:');
  });

  it('refuses a path of only spaces', () => {
    expect(() => parseDatabasePath('   ')).toThrow('Invalid DATABASE_PATH');
  });

  it('is read by readConfig', () => {
    expect(readConfig({ DATABASE_PATH: ':memory:' }).databasePath).toBe(':memory:');
  });
});

describe('parseDemoProviderLogins', () => {
  it('is empty when unset or empty', () => {
    expect(parseDemoProviderLogins(undefined)).toEqual([]);
    expect(parseDemoProviderLogins('')).toEqual([]);
    expect(parseDemoProviderLogins(' , ')).toEqual([]);
  });

  it('splits a comma separated list and trims each login', () => {
    expect(parseDemoProviderLogins('demo-organizer, demo-visitor')).toEqual([
      'demo-organizer',
      'demo-visitor',
    ]);
  });
});

describe('demo provider settings in readConfig', () => {
  const signIn = {
    OAUTH_AUTHORIZE_URL: 'https://api.example/demo-oauth/authorize',
    OAUTH_TOKEN_URL: 'https://api.example/demo-oauth/token',
    OAUTH_USER_URL: 'https://api.example/demo-oauth/user',
    OAUTH_CLIENT_ID: 'fake-client-id',
    OAUTH_CLIENT_SECRET: 'fake-client-secret',
    OAUTH_REDIRECT_URI: 'https://cms.example/auth/callback/provider',
    BETTER_AUTH_SECRET: 'a'.repeat(32),
    AUTH_BASE_URL: 'https://cms.example',
  };

  it('carries the logins when a provider is configured', () => {
    const config = readConfig({ ...signIn, FAKE_OAUTH_LOGINS: 'demo-organizer,demo-visitor' });
    expect(config.demoProviderLogins).toEqual(['demo-organizer', 'demo-visitor']);
  });

  it('leaves them out when the setting is unset or empty', () => {
    expect('demoProviderLogins' in readConfig(signIn)).toBe(false);
    expect('demoProviderLogins' in readConfig({ ...signIn, FAKE_OAUTH_LOGINS: '' })).toBe(false);
  });

  it('refuses the logins without the sign-in settings', () => {
    expect(() => readConfig({ FAKE_OAUTH_LOGINS: 'demo-organizer' })).toThrow(
      'FAKE_OAUTH_LOGINS needs the OAUTH_* settings',
    );
  });
});
