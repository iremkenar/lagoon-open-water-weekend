import { describe, expect, it } from 'vitest';
import {
  defaultHost,
  defaultPort,
  maxDelayMs,
  parseDelayMs,
  parseHost,
  parseNow,
  parsePort,
  parseTestControls,
  readConfig,
  parseOperatorToken,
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
    expect(readConfig({})).toEqual({ host: '127.0.0.1', port: 4000, delayMs: 0 });
  });

  it('reads HOST and PORT from the environment', () => {
    expect(readConfig({ HOST: '0.0.0.0', PORT: '4100' })).toEqual({
      host: '0.0.0.0',
      port: 4100,
      delayMs: 0,
    });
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
    expect(readConfig(enabled)).toEqual({ host: '127.0.0.1', port: 4000, delayMs: 0 });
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

describe('parseOperatorToken', () => {
  it('is absent when unset or empty', () => {
    expect(parseOperatorToken(undefined)).toBeUndefined();
    expect(parseOperatorToken('')).toBeUndefined();
  });

  it('returns a token without whitespace as it is', () => {
    expect(parseOperatorToken('test-operator-token')).toBe('test-operator-token');
  });

  it.each(['has space', ' padded', 'tab\there'])('rejects "%s"', (value) => {
    expect(() => parseOperatorToken(value)).toThrow('Invalid OPERATOR_TOKEN');
  });

  it('is read from the environment and left out when unset', () => {
    expect(readConfig({ OPERATOR_TOKEN: 'test-operator-token' }).operatorToken).toBe(
      'test-operator-token',
    );
    expect('operatorToken' in readConfig({})).toBe(false);
  });
});
