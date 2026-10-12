import { describe, expect, it } from 'vitest';
import type { Course, Entrant, Session } from './domain';
import { createCaller } from './router';
import { createTestStore, testCourses, testEntrants, testSessions } from './test-store.test-helper';

const text = (en: string) => ({ en, tr: `${en} (tr)` });

const untimedCourse: Course = {
  ...(testCourses[2] as Course),
  id: 'u1',
  title: text('Test untimed'),
  timed: false,
  timeLimitSeconds: null,
  minimumAge: 6,
  maximumAge: 12,
};
const teamCourse: Course = { ...(testCourses[0] as Course), id: 't1', teams: true };

const sessionAt = (id: string, courseId: string, time: string): Session => ({
  id,
  day: 'saturday',
  time,
  title: text(id),
  location: text('Test beach'),
  courseId,
});

const kids: Entrant[] = [
  { bib: 31, name: 'Test Thirty-one', courseId: 'u1', sex: 'women', age: 9 },
  { bib: 30, name: 'Test Thirty', courseId: 'u1', sex: 'men', age: 11 },
];

const storeAt = () =>
  createTestStore({
    listCourses: () => [...testCourses, untimedCourse, teamCourse],
    listSessions: () => [
      ...testSessions,
      sessionAt('s-c3', 'c3', '09:00'),
      sessionAt('s-u1', 'u1', '10:00'),
      sessionAt('s-t1', 't1', '11:00'),
    ],
    listEntrants: () => [...testEntrants, ...kids],
    listUntimedFinishers: () => [
      { bib: 31, courseId: 'u1' },
      { bib: 30, courseId: 'u1' },
    ],
  });

const afterAll = () => new Date('2027-05-30T20:00:00+03:00');
const caller = createCaller({ store: storeAt(), now: afterAll });

const standings = async (courseId: string) => {
  const result = await caller.results.standings({ courseId });
  if (result.kind !== 'timed') throw new Error(`Expected timed, got ${result.kind}`);
  return result;
};

describe('results.standings', () => {
  it('returns ranked finishers with time behind and age-group ranks', async () => {
    const { finishers } = await standings('c3');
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
    const { nonFinishers } = await standings('c3');
    expect(nonFinishers).toEqual([
      { bib: 15, name: 'Test Fifteen', ageGroup: 'W 16-17', status: 'DNF' },
      { bib: 14, name: 'Test Fourteen', ageGroup: 'M 40-44', status: 'OTL' },
    ]);
  });

  it('says timed for a timed individual course', async () => {
    expect((await caller.results.standings({ courseId: 'c3' })).kind).toBe('timed');
  });

  it('answers NOT_FOUND for an unknown course', async () => {
    await expect(caller.results.standings({ courseId: 'nope' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('lists the untimed finishers by bib, without times, ranks or statuses', async () => {
    expect(await caller.results.standings({ courseId: 'u1' })).toEqual({
      kind: 'untimed',
      finishers: [
        { bib: 30, name: 'Test Thirty', ageGroup: 'M U14' },
        { bib: 31, name: 'Test Thirty-one', ageGroup: 'W U14' },
      ],
    });
  });

  it('says teams for a team course and lists no people', async () => {
    expect(await caller.results.standings({ courseId: 't1' })).toEqual({ kind: 'teams' });
  });

  it('holds back results until the course has started', async () => {
    const before = createCaller({
      store: storeAt(),
      now: () => new Date('2027-05-29T08:59:59+03:00'),
    });
    expect(await before.results.standings({ courseId: 'c3' })).toEqual({
      kind: 'notStarted',
      startsAt: '2027-05-29T09:00:00+03:00',
    });
  });

  it('shows results from the moment the course starts', async () => {
    const atStart = createCaller({
      store: storeAt(),
      now: () => new Date('2027-05-29T09:00:00+03:00'),
    });
    expect((await atStart.results.standings({ courseId: 'c3' })).kind).toBe('timed');
  });

  it('holds back a course that has no scheduled start', async () => {
    const unscheduled = createCaller({
      store: createTestStore(),
      now: afterAll,
    });
    expect(await unscheduled.results.standings({ courseId: 'c3' })).toEqual({
      kind: 'notStarted',
      startsAt: null,
    });
  });

  it('rejects a missing course id', async () => {
    // @ts-expect-error courseId is required
    await expect(caller.results.standings({})).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('fails when a finisher has no entrant', async () => {
    const broken = createCaller({
      store: createTestStore({
        listSessions: () => [...testSessions, sessionAt('s-c3', 'c3', '09:00')],
        listEntrants: () => [],
      }),
      now: afterAll,
    });
    await expect(broken.results.standings({ courseId: 'c3' })).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
