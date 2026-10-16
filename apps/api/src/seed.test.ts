import {
  ageBands,
  ageGroupFor,
  courseSchema,
  createCaller,
  entrantSchema,
  isEligible,
  resultSchema,
  untimedFinisherSchema,
  statusForFinish,
} from '@lagoon/shared';
import { describe, expect, it } from 'vitest';
import { courses, entrants, results, untimedFinishers } from './seed';
import { createTestDatabase } from './db/test-database.test-helper';
import { createStore } from './store';

const courseById = new Map(courses.map((c) => [c.id, c]));
const entrantByBib = new Map(entrants.map((e) => [e.bib, e]));
const timedIndividualCourseIds = ['1500m', '3km', '6km'];
const kidsEntrants = entrants.filter((e) => e.courseId === 'kids');

describe('seed courses', () => {
  it('has a course for every race in the schedule', () => {
    expect(courses.map((c) => c.id)).toEqual(['1500m', '3km', '6km', 'relay', 'kids']);
  });

  it('matches the shared course schema', () => {
    for (const c of courses) expect(courseSchema.safeParse(c).success).toBe(true);
  });

  it('applies the agreed rules to the long courses', () => {
    expect(courseById.get('1500m')).toMatchObject({
      timeLimitSeconds: 4500,
      minimumAge: 14,
      mandatoryBuoy: false,
    });
    expect(courseById.get('3km')).toMatchObject({
      timeLimitSeconds: 9000,
      minimumAge: 16,
      mandatoryBuoy: true,
    });
    expect(courseById.get('6km')).toMatchObject({
      timeLimitSeconds: 14400,
      minimumAge: 18,
      mandatoryBuoy: true,
    });
  });

  it('marks only the relay as a team course', () => {
    expect(courses.filter((c) => c.teams).map((c) => c.id)).toEqual(['relay']);
  });

  it('keeps the kids swim untimed with an age range', () => {
    expect(courseById.get('kids')).toMatchObject({
      timed: false,
      timeLimitSeconds: null,
      minimumAge: 6,
      maximumAge: 12,
    });
  });
});

describe('seed entrants and results', () => {
  it('matches the shared schemas', () => {
    for (const e of entrants) expect(entrantSchema.safeParse(e).success).toBe(true);
    for (const r of results) expect(resultSchema.safeParse(r).success).toBe(true);
  });

  it('uses each bib once', () => {
    expect(new Set(entrants.map((e) => e.bib)).size).toBe(entrants.length);
    expect(new Set(results.map((r) => r.bib)).size).toBe(results.length);
  });

  it('gives every result an entrant on the same course', () => {
    for (const r of results) expect(entrantByBib.get(r.bib)?.courseId).toBe(r.courseId);
  });

  it('gives every entrant a known course', () => {
    for (const e of entrants) expect(courseById.has(e.courseId), `course of ${e.bib}`).toBe(true);
  });

  it('gives every result an entrant who may swim that course', () => {
    for (const r of results) {
      const entrant = entrantByBib.get(r.bib);
      const course = courseById.get(r.courseId);
      expect(entrant, `entrant for bib ${r.bib}`).toBeDefined();
      expect(course, `course ${r.courseId}`).toBeDefined();
      if (entrant && course) expect(isEligible(entrant, course)).toBe(true);
    }
  });

  it('only has results for the timed individual courses', () => {
    expect(new Set(results.map((r) => r.courseId))).toEqual(new Set(timedIndividualCourseIds));
  });

  it('keeps every finisher within the time limit of the course', () => {
    for (const r of results.filter((x) => x.status === 'finished')) {
      const course = courseById.get(r.courseId);
      if (course && r.finishSeconds !== null) {
        expect(statusForFinish(r.finishSeconds, course)).toBe('finished');
      }
    }
  });

  it.each(timedIndividualCourseIds)('has finishers and every non-finish status on %s', (id) => {
    const rows = results.filter((r) => r.courseId === id);
    expect(rows.filter((r) => r.status === 'finished').length).toBeGreaterThanOrEqual(10);
    const statuses = new Set(rows.map((r) => r.status));
    for (const s of ['DNF', 'DNS', 'DSQ', 'OTL']) expect(statuses.has(s as never)).toBe(true);
  });

  it('has a tie in finish time on the 1.5 km', () => {
    const times = results
      .filter((r) => r.courseId === '1500m' && r.finishSeconds !== null)
      .map((r) => r.finishSeconds);
    expect(new Set(times).size).toBeLessThan(times.length);
  });

  it('covers every age group from 14-15 upwards for women and men', () => {
    const present = new Set(entrants.map((e) => ageGroupFor(e.age, e.sex)));
    const expected = ageBands
      .filter((band) => band !== 'U14')
      .flatMap((band) => [`W ${band}`, `M ${band}`]);
    for (const group of expected) expect(present.has(group), group).toBe(true);
  });
});

describe('seed kids swim', () => {
  it('has entrants who may swim the course, and no relay entrants', () => {
    expect(kidsEntrants.length).toBeGreaterThanOrEqual(8);
    const kids = courseById.get('kids');
    for (const e of kidsEntrants) if (kids) expect(isEligible(e, kids)).toBe(true);
    expect(entrants.some((e) => e.courseId === 'relay')).toBe(false);
  });

  it('has finishers who are entrants, with fewer finishers than entrants', () => {
    const finishers = untimedFinishers.filter((f) => f.courseId === 'kids');
    expect(finishers.length).toBeGreaterThan(0);
    expect(finishers.length).toBeLessThan(kidsEntrants.length);
    for (const f of finishers) expect(entrantByBib.get(f.bib)?.courseId).toBe('kids');
    for (const f of untimedFinishers) expect(untimedFinisherSchema.safeParse(f).success).toBe(true);
  });

  it('has no timed result for the kids swim', () => {
    expect(results.some((r) => r.courseId === 'kids')).toBe(false);
  });
});

describe('standings from the seed', () => {
  const caller = createCaller({
    store: createStore(createTestDatabase()),
    now: () => new Date('2027-05-31T00:00:00+03:00'),
  });

  it.each(timedIndividualCourseIds)('classifies every finisher on %s', async (courseId) => {
    const standings = await caller.results.standings({ courseId });
    if (standings.kind !== 'timed') throw new Error(`Expected timed, got ${standings.kind}`);
    const { finishers, nonFinishers } = standings;
    const rows = results.filter((r) => r.courseId === courseId);
    expect(finishers).toHaveLength(rows.filter((r) => r.status === 'finished').length);
    expect(nonFinishers).toHaveLength(rows.filter((r) => r.status !== 'finished').length);
    expect(finishers[0]).toMatchObject({ rank: 1, secondsBehind: 0, plaque: true });
  });

  it('lists the kids finishers without times', async () => {
    const standings = await caller.results.standings({ courseId: 'kids' });
    expect(standings.kind).toBe('untimed');
  });

  it('shows the relay as a team course', async () => {
    expect(await caller.results.standings({ courseId: 'relay' })).toEqual({ kind: 'teams' });
  });
});

describe('start list from the seed', () => {
  const caller = createCaller({
    store: createStore(createTestDatabase()),
    now: () => new Date('2027-05-26T12:00:00+03:00'),
  });

  it('lists the kids entrants including a child who did not finish', async () => {
    const list = await caller.startList.byCourse({ courseId: 'kids' });
    expect(list).toMatchObject({ kind: 'published' });
    if (list.kind === 'published') expect(list.entrants.map((e) => e.bib)).toContain(405);
  });

  it('holds the names back a second earlier', async () => {
    const early = createCaller({
      store: createStore(createTestDatabase()),
      now: () => new Date('2027-05-26T11:59:59+03:00'),
    });
    expect((await early.startList.byCourse({ courseId: 'kids' })).kind).toBe('unpublished');
  });
});
