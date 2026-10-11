import { describe, expect, it } from 'vitest';
import { createCaller } from './router';
import { createTestStore } from './test-store.test-helper';

const caller = createCaller({ store: createTestStore() });

describe('schedule.list', () => {
  it('returns every session when no day is given', async () => {
    const sessions = await caller.schedule.list({});
    expect(sessions.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
  });

  it('filters by day', async () => {
    const sessions = await caller.schedule.list({ day: 'sunday' });
    expect(sessions.map((s) => s.id)).toEqual(['s2', 's3']);
  });

  it('keeps a null time for items without a fixed time', async () => {
    const [awards] = await caller.schedule.list({ day: 'sunday' });
    expect(awards?.time).toBeNull();
  });

  it('rejects a day that does not exist', async () => {
    // @ts-expect-error the input type only allows friday, saturday or sunday
    await expect(caller.schedule.list({ day: 'monday' })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });
});

describe('results.list', () => {
  it('returns only the requested course', async () => {
    const rows = await caller.results.list({ courseId: 'c1' });
    expect(rows.map((r) => r.bib)).toEqual([1, 2, 3]);
  });

  it('filters by status within a course', async () => {
    const rows = await caller.results.list({ courseId: 'c1', status: 'DNF' });
    expect(rows.map((r) => r.bib)).toEqual([2]);
  });

  it('returns an empty list for an unknown course', async () => {
    expect(await caller.results.list({ courseId: 'nope' })).toEqual([]);
  });

  it.each(['finished', 'DNF', 'DNS', 'DSQ', 'OTL'] as const)(
    'accepts status %s',
    async (status) => {
      await expect(caller.results.list({ courseId: 'c1', status })).resolves.toBeInstanceOf(Array);
    },
  );

  it('rejects an unknown status', async () => {
    // @ts-expect-error LOST is not a ResultStatus
    await expect(caller.results.list({ courseId: 'c1', status: 'LOST' })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });

  it('rejects a missing course id', async () => {
    // @ts-expect-error courseId is required
    await expect(caller.results.list({})).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects a finished result that has no finish time', async () => {
    const broken = createCaller({
      store: createTestStore({
        listResults: () => [
          { bib: 9, name: 'Bad', courseId: 'c1', status: 'finished', finishSeconds: null },
        ],
      }),
    });
    await expect(broken.results.list({ courseId: 'c1' })).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  it('rejects a response that breaks the output schema', async () => {
    const broken = createCaller({
      store: createTestStore({
        // @ts-expect-error the store returns a status outside the union
        listResults: () => [
          { bib: 9, name: 'Bad', courseId: 'c1', status: 'LOST', finishSeconds: null },
        ],
      }),
    });
    await expect(broken.results.list({ courseId: 'c1' })).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
