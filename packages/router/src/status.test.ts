import { describe, expect, it } from 'vitest';
import { assertNever, isRanked, matchResultStatus, resultStatusSchema } from './status';

describe('resultStatusSchema', () => {
  it('lists exactly the four statuses', () => {
    expect(resultStatusSchema.options).toEqual(['finished', 'DNF', 'DNS', 'DSQ']);
  });
});

describe('matchResultStatus', () => {
  const handlers = { finished: () => 'F', DNF: () => 'N', DNS: () => 'S', DSQ: () => 'Q' };

  it.each([
    ['finished', 'F'],
    ['DNF', 'N'],
    ['DNS', 'S'],
    ['DSQ', 'Q'],
  ] as const)('runs only the handler for %s', (status, expected) => {
    expect(matchResultStatus(status, handlers)).toBe(expected);
  });
});

describe('isRanked', () => {
  it('ranks only finishers', () => {
    expect(isRanked('finished')).toBe(true);
    expect(isRanked('DNF')).toBe(false);
    expect(isRanked('DNS')).toBe(false);
    expect(isRanked('DSQ')).toBe(false);
  });
});

describe('assertNever', () => {
  it('throws if an unhandled value reaches it at runtime', () => {
    expect(() => assertNever('WITHDRAWN' as never)).toThrow('Unhandled value: WITHDRAWN');
  });
});
