import { describe, expect, it } from 'vitest';
import { createCaller } from './router';
import { createTestStore } from './test-store.test-helper';

const caller = createCaller({ store: createTestStore(), now: () => new Date() });

describe('results.standings', () => {
  it('returns ranked finishers with time behind and age-group ranks', async () => {
    const { finishers } = await caller.results.standings({ courseId: 'c3' });
    expect(finishers).toEqual([
      {
        bib: 12,
        name: 'Test Twelve',
        finishSeconds: 1700,
        rank: 1,
        secondsBehind: 0,
        ageGroup: 'W 25-29',
        ageGroupRank: 1,
        medal: true,
        plaque: true,
      },
      {
        bib: 11,
        name: 'Test Eleven',
        finishSeconds: 1800,
        rank: 2,
        secondsBehind: 100,
        ageGroup: 'M 25-29',
        ageGroupRank: 1,
        medal: true,
        plaque: true,
      },
      {
        bib: 13,
        name: 'Test Thirteen',
        finishSeconds: 1800,
        rank: 2,
        secondsBehind: 100,
        ageGroup: 'M 25-29',
        ageGroupRank: 1,
        medal: true,
        plaque: true,
      },
    ]);
  });

  it('lists non-finishers with their status after the finishers', async () => {
    const { nonFinishers } = await caller.results.standings({ courseId: 'c3' });
    expect(nonFinishers).toEqual([
      { bib: 15, name: 'Test Fifteen', status: 'DNF' },
      { bib: 14, name: 'Test Fourteen', status: 'OTL' },
    ]);
  });

  it('returns empty lists for an unknown course', async () => {
    expect(await caller.results.standings({ courseId: 'nope' })).toEqual({
      finishers: [],
      nonFinishers: [],
    });
  });

  it('rejects a missing course id', async () => {
    // @ts-expect-error courseId is required
    await expect(caller.results.standings({})).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('fails when a finisher has no entrant', async () => {
    const broken = createCaller({
      store: createTestStore({ listEntrants: () => [] }),
      now: () => new Date(),
    });
    await expect(broken.results.standings({ courseId: 'c3' })).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
