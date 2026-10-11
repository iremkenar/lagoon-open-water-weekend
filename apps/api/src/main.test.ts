import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function start(env: Record<string, string>) {
  return spawnSync(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
    cwd: join(import.meta.dirname, '..'),
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 20_000,
  });
}

describe('start-up with an invalid setting', () => {
  it('prints one line and exits with code 1 for an invalid PORT', () => {
    const result = start({ PORT: 'abc' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid PORT "abc": expected a whole number',
    ]);
  });

  it('prints one line and exits with code 1 for an invalid HOST', () => {
    const result = start({ HOST: 'a b' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid HOST "a b": expected an address or name',
    ]);
  });

  it('prints one line and exits with code 1 for an invalid NOW', () => {
    const result = start({ NOW: 'tomorrow' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid NOW "tomorrow": expected a date and time with a UTC offset, such as 2027-06-05T09:00:00+03:00',
    ]);
  });

  it('prints one line and exits with code 1 for an invalid TEST_API_DELAY_MS', () => {
    const result = start({ TEST_API_DELAY_MS: '-5' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid TEST_API_DELAY_MS "-5": expected a whole number of milliseconds from 0 to 10000',
    ]);
  });
});
