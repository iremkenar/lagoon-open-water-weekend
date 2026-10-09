import { describe, expect, it } from 'vitest';
import { defaultHost, defaultPort, parseHost, parsePort, readConfig } from './config';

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
    expect(readConfig({})).toEqual({ host: '127.0.0.1', port: 4000 });
  });

  it('reads HOST and PORT from the environment', () => {
    expect(readConfig({ HOST: '0.0.0.0', PORT: '4100' })).toEqual({ host: '0.0.0.0', port: 4100 });
  });
});
