import { describe, expect, it } from 'vitest';
import { resultSchema } from './schemas';

const base = { bib: 1, name: 'Test One', courseId: 'c1' };

describe('resultSchema finish time rule', () => {
  it('accepts a finished result with a finish time', () => {
    expect(
      resultSchema.safeParse({ ...base, status: 'finished', finishSeconds: 1800 }).success,
    ).toBe(true);
  });

  it('rejects a finished result without a finish time', () => {
    const parsed = resultSchema.safeParse({ ...base, status: 'finished', finishSeconds: null });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path).toEqual(['finishSeconds']);
  });

  it.each(['DNF', 'DNS', 'DSQ'] as const)('accepts %s without a finish time', (status) => {
    expect(resultSchema.safeParse({ ...base, status, finishSeconds: null }).success).toBe(true);
  });

  it.each(['DNF', 'DNS', 'DSQ'] as const)('rejects %s with a finish time', (status) => {
    expect(resultSchema.safeParse({ ...base, status, finishSeconds: 1800 }).success).toBe(false);
  });
});
