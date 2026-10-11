import {
  ageBands,
  ageGroupFor,
  courseSchema,
  createCaller,
  entrantSchema,
  isEligible,
  resultSchema,
  statusForFinish,
} from '@lagoon/router';
import { describe, expect, it } from 'vitest';
import { courses, entrants, results } from './seed';
import { createStore } from './store';

const courseById = new Map(courses.map((c) => [c.id, c]));
const entrantByBib = new Map(entrants.map((e) => [e.bib, e]));
const timedIndividualCourseIds = ['1500m', '3km', '6km'];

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

describe('standings from the seed', () => {
  const caller = createCaller({ store: createStore(), now: () => new Date() });

  it.each(timedIndividualCourseIds)('classifies every finisher on %s', async (courseId) => {
    const { finishers, nonFinishers } = await caller.results.standings({ courseId });
    const rows = results.filter((r) => r.courseId === courseId);
    expect(finishers).toHaveLength(rows.filter((r) => r.status === 'finished').length);
    expect(nonFinishers).toHaveLength(rows.filter((r) => r.status !== 'finished').length);
    expect(finishers[0]).toMatchObject({ rank: 1, secondsBehind: 0, plaque: true });
  });
});
