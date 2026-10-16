import { describe, expect, it } from 'vitest';
import { assertNever, isRanked, matchResultStatus, resultStatusSchema } from './status';

describe('resultStatusSchema', () => {
  it('lists exactly the five statuses', () => {
    expect(resultStatusSchema.options).toEqual(['finished', 'DNF', 'DNS', 'DSQ', 'OTL']);
  });
});

describe('matchResultStatus', () => {
  const handlers = {
    finished: () => 'F',
    DNF: () => 'N',
    DNS: () => 'S',
    DSQ: () => 'Q',
    OTL: () => 'T',
  };

  it.each([
    ['finished', 'F'],
    ['DNF', 'N'],
    ['DNS', 'S'],
    ['DSQ', 'Q'],
    ['OTL', 'T'],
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
    expect(isRanked('OTL')).toBe(false);
  });
});

describe('assertNever', () => {
  it('throws if an unhandled value reaches it at runtime', () => {
    expect(() => assertNever('WITHDRAWN' as never)).toThrow('Unhandled value: WITHDRAWN');
  });
});
