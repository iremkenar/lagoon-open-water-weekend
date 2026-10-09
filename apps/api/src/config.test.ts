import { describe, expect, it } from 'vitest';
import { defaultPort, parsePort } from './config';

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
