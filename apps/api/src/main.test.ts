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
  it('prints one line and exits with code 1 when the database cannot be opened', () => {
    const result = start({
      JWT_SECRET: 'x'.repeat(32),
      DATABASE_PATH: join(import.meta.filename, 'lagoon.db'),
    });
    expect(result.status).toBe(1);
    const lines = result.stderr.trimEnd().split('\n');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^api: Cannot open the database at ".*lagoon\.db": /);
  });

  it('prints one line and exits with code 1 for an empty DATABASE_PATH of only spaces', () => {
    const result = start({ DATABASE_PATH: '   ' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid DATABASE_PATH "   ": expected a file path or :memory:',
    ]);
  });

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
    const result = start({ TEST_CONTROLS: '1', NOW: 'tomorrow' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid NOW "tomorrow": expected a date and time with a UTC offset, such as 2027-05-29T09:00:00+03:00',
    ]);
  });

  it('prints one line and exits with code 1 for an invalid TEST_API_DELAY_MS', () => {
    const result = start({ TEST_CONTROLS: '1', TEST_API_DELAY_MS: '-5' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid TEST_API_DELAY_MS "-5": expected a whole number of milliseconds from 0 to 10000',
    ]);
  });

  it('refuses NOW without test controls, with one line and exit code 1', () => {
    const result = start({ NOW: '2027-05-29T09:00:00+03:00' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual(['api: NOW needs TEST_CONTROLS=1']);
  });

  it('refuses TEST_API_DELAY_MS without test controls, even in production mode', () => {
    const result = start({ NODE_ENV: 'production', TEST_API_DELAY_MS: '300' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: TEST_API_DELAY_MS needs TEST_CONTROLS=1',
    ]);
  });

  it('refuses an invalid TEST_CONTROLS', () => {
    const result = start({ TEST_CONTROLS: 'yes' });
    expect(result.status).toBe(1);
    expect(result.stderr.trimEnd().split('\n')).toEqual([
      'api: Invalid TEST_CONTROLS "yes": expected 1, or leave it unset',
    ]);
  });
});
