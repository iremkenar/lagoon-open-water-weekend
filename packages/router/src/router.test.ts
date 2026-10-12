import { describe, expect, it } from 'vitest';
import { createCaller } from './router';
import { createTestStore } from './test-store.test-helper';

const caller = createCaller({
  store: createTestStore(),
  now: () => new Date('2027-05-29T09:00:00+03:00'),
});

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

  it('returns nothing before the course has started', async () => {
    expect(await caller.results.list({ courseId: 'c2' })).toEqual([]);
  });

  it('returns nothing for a course without a scheduled start', async () => {
    expect(await caller.results.list({ courseId: 'c3' })).toEqual([]);
  });

  it('returns results from the moment the course starts', async () => {
    const atStart = createCaller({
      store: createTestStore(),
      now: () => new Date('2027-05-29T08:30:00+03:00'),
    });
    expect((await atStart.results.list({ courseId: 'c1' })).length).toBe(3);
    const justBefore = createCaller({
      store: createTestStore(),
      now: () => new Date('2027-05-29T08:29:59+03:00'),
    });
    expect(await justBefore.results.list({ courseId: 'c1' })).toEqual([]);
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
      now: () => new Date('2027-05-29T09:00:00+03:00'),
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
      now: () => new Date('2027-05-29T09:00:00+03:00'),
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

describe('context clock', () => {
  const at = (now: string) => createCaller({ store: createTestStore(), now: () => new Date(now) });

  it('derives the course status from the clock in the context, never from the input', async () => {
    const before = await at('2027-05-29T08:29:59+03:00').courses.byId({ courseId: 'c1' });
    const during = await at('2027-05-29T08:30:00+03:00').courses.byId({ courseId: 'c1' });
    const after = await at('2027-05-29T09:45:00+03:00').courses.byId({ courseId: 'c1' });
    expect([before.status, during.status, after.status]).toEqual([
      'upcoming',
      'in-progress',
      'finished',
    ]);
  });
});

describe('event.get', () => {
  it('returns the name, zone, race days and key dates', async () => {
    const event = await caller.event.get();
    expect(event.timeZone).toBe('Europe/Istanbul');
    expect(event.days.friday).toBe('2027-05-28');
    expect(event.keyDates.registrationCloses).toBe('2027-05-24T17:00:00+03:00');
  });

  it('derives the race weekend from the race days', async () => {
    const event = await caller.event.get();
    expect(event.raceWeekend).toEqual({ first: '2027-05-28', last: '2027-05-30' });
  });
});

describe('schedule.list start instants', () => {
  it('gives each timed session its start with the zone offset', async () => {
    const sessions = await caller.schedule.list({});
    expect(sessions.map((s) => s.startsAt)).toEqual([
      '2027-05-29T08:30:00+03:00',
      null,
      '2027-05-30T10:00:00+03:00',
    ]);
  });

  it('keeps both languages and the course link', async () => {
    const [first] = await caller.schedule.list({});
    expect(first?.title).toEqual({ en: 'Test swim A', tr: 'Test swim A (tr)' });
    expect(first?.courseId).toBe('c1');
  });
});

describe('courses.list', () => {
  const at = (now: string) => createCaller({ store: createTestStore(), now: () => new Date(now) });

  it('returns every course with its start taken from its session', async () => {
    const courses = await at('2027-05-24T00:00:00+03:00').courses.list();
    expect(courses.map((c) => [c.id, c.startsAt])).toEqual([
      ['c1', '2027-05-29T08:30:00+03:00'],
      ['c2', '2027-05-30T10:00:00+03:00'],
      ['c3', null],
    ]);
  });

  it('labels each course upcoming, in progress or finished, in all three states', async () => {
    const statuses = async (now: string) => (await at(now).courses.list()).map((c) => c.status);
    expect(await statuses('2027-05-29T07:00:00+03:00')).toEqual(['upcoming', 'upcoming', null]);
    expect(await statuses('2027-05-29T09:00:00+03:00')).toEqual(['in-progress', 'upcoming', null]);
    expect(await statuses('2027-05-30T13:00:00+03:00')).toEqual(['finished', 'finished', null]);
  });
});

describe('courses.byId', () => {
  it('returns one course with both languages', async () => {
    const course = await caller.courses.byId({ courseId: 'c2' });
    expect(course.title.tr).toBe('Test course two (tr)');
    expect(course.startsAt).toBe('2027-05-30T10:00:00+03:00');
  });

  it('answers NOT_FOUND for an unknown course', async () => {
    await expect(caller.courses.byId({ courseId: 'nope' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rejects an empty course id', async () => {
    await expect(caller.courses.byId({ courseId: '' })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });
});
