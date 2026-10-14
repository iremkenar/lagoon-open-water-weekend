import { describe, expect, it } from 'vitest';
import { roles, type Role } from './roles';
import { createCaller } from './router';
import { resultStatusSchema } from './status';
import { createTestStore } from './test-store.test-helper';

const beforeAnyStart = () => new Date('2027-05-01T09:00:00+03:00');

function callerAs(role: Role | null) {
  return createCaller({
    store: createTestStore(),
    now: beforeAnyStart,
    session: role === null ? null : { login: 'test-login', role },
  });
}

const operator = () => callerAs('organizer');

describe('editor access', () => {
  type Caller = ReturnType<typeof callerAs>;
  const calls: Record<string, { call: (c: Caller) => Promise<unknown>; allowed: Role[] }> = {
    entrants: { call: (c) => c.editor.entrants(), allowed: ['organizer'] },
    updateEntrant: {
      call: (c) =>
        c.editor.updateEntrant({ bib: 1, name: 'Test One', courseId: 'c1', sex: 'women', age: 31 }),
      allowed: ['organizer'],
    },
    results: { call: (c) => c.editor.results(), allowed: ['organizer', 'timing-operator'] },
    updateResult: {
      call: (c) =>
        c.editor.updateResult({
          bib: 1,
          name: 'Test One',
          courseId: 'c1',
          status: 'finished',
          finishSeconds: 1700,
        }),
      allowed: ['organizer', 'timing-operator'],
    },
  };

  it.each(Object.keys(calls))('%s rejects a request without a session', async (name) => {
    await expect(calls[name]!.call(callerAs(null))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it.each(Object.keys(calls))('%s accepts exactly the roles in the table', async (name) => {
    const { call, allowed } = calls[name]!;
    for (const role of roles) {
      const outcome = call(callerAs(role));
      if (allowed.includes(role)) await expect(outcome).resolves.toBeDefined();
      else await expect(outcome).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
  });

  it('keeps the public procedures open to a caller without a session', async () => {
    await expect(callerAs(null).event.get()).resolves.toBeDefined();
  });
});

describe('editor lists', () => {
  it('returns every result, also for courses that have not started', async () => {
    const rows = await operator().editor.results();
    expect(rows.map((r) => r.bib)).toEqual([1, 2, 3, 4, 11, 12, 13, 14, 15]);
  });
});

describe('editor.updateEntrant', () => {
  it('replaces the entrant and shows it in the next list', async () => {
    const caller = operator();
    const saved = await caller.editor.updateEntrant({
      bib: 2,
      name: 'Test Two Renamed',
      courseId: 'c2',
      sex: 'men',
      age: 42,
    });
    expect(saved.name).toBe('Test Two Renamed');
    const listed = (await caller.editor.entrants()).find((e) => e.bib === 2);
    expect(listed).toEqual(saved);
  });

  it('rejects an unknown bib', async () => {
    await expect(
      operator().editor.updateEntrant({
        bib: 999,
        name: 'Nobody',
        courseId: 'c1',
        sex: 'men',
        age: 30,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects an unknown course', async () => {
    await expect(
      operator().editor.updateEntrant({
        bib: 1,
        name: 'Test One',
        courseId: 'missing',
        sex: 'women',
        age: 30,
      }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects an empty name', async () => {
    await expect(
      operator().editor.updateEntrant({
        bib: 1,
        name: '',
        courseId: 'c1',
        sex: 'women',
        age: 30,
      }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});

describe('editor.updateResult', () => {
  const base = { bib: 1, name: 'Test One', courseId: 'c1' };

  it.each(resultStatusSchema.options)('accepts a valid %s result', async (status) => {
    const finishSeconds = status === 'finished' ? 1650 : null;
    const saved = await operator().editor.updateResult({ ...base, status, finishSeconds });
    expect(saved).toEqual({ ...base, status, finishSeconds });
  });

  it('shows the saved result in the next list', async () => {
    const caller = operator();
    await caller.editor.updateResult({ ...base, status: 'OTL', finishSeconds: null });
    const listed = (await caller.editor.results()).find((r) => r.bib === 1);
    expect(listed?.status).toBe('OTL');
  });

  it('rejects a finished result without a finish time', async () => {
    await expect(
      operator().editor.updateResult({ ...base, status: 'finished', finishSeconds: null }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects a finish time on a result that did not finish', async () => {
    await expect(
      operator().editor.updateResult({ ...base, status: 'DNF', finishSeconds: 1200 }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects an unknown bib', async () => {
    await expect(
      operator().editor.updateResult({
        ...base,
        bib: 999,
        status: 'DNS',
        finishSeconds: null,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects an unknown course', async () => {
    await expect(
      operator().editor.updateResult({
        ...base,
        courseId: 'missing',
        status: 'DNS',
        finishSeconds: null,
      }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});
