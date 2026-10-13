import { describe, expect, it } from 'vitest';
import type { Course } from './domain';
import { createCaller } from './router';
import { createTestStore, testCourses } from './test-store.test-helper';

const teamCourse: Course = { ...(testCourses[0] as Course), id: 't1', teams: true };
const store = createTestStore({ listCourses: () => [...testCourses, teamCourse] });
const at = (now: string) => createCaller({ store, now: () => new Date(now) });

const published = '2027-05-26T12:00:00+03:00';

describe('startList.byCourse', () => {
  it('holds back the names until the publication time', async () => {
    const result = await at('2027-05-26T11:59:59+03:00').startList.byCourse({ courseId: 'c1' });
    expect(result).toEqual({ kind: 'unpublished', publishesAt: published });
  });

  it('lists the entrants of the course by bib from the publication time', async () => {
    const result = await at(published).startList.byCourse({ courseId: 'c1' });
    expect(result).toEqual({
      kind: 'published',
      entrants: [
        { bib: 1, name: 'Test One', ageGroup: 'W 30-34' },
        { bib: 2, name: 'Test Two', ageGroup: 'M 40-44' },
        { bib: 3, name: 'Test Three', ageGroup: 'M 50-54' },
      ],
    });
  });

  it('does not list entrants of other courses', async () => {
    const result = await at(published).startList.byCourse({ courseId: 'c2' });
    expect(result).toMatchObject({ entrants: [{ bib: 4 }] });
  });

  it('says teams for a team course, once published', async () => {
    expect(await at(published).startList.byCourse({ courseId: 't1' })).toEqual({ kind: 'teams' });
  });

  it('says teams for a team course before the publication time too', async () => {
    expect(await at('2027-05-26T11:59:59+03:00').startList.byCourse({ courseId: 't1' })).toEqual({
      kind: 'teams',
    });
  });

  it('answers NOT_FOUND for an unknown course', async () => {
    await expect(at(published).startList.byCourse({ courseId: 'nope' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rejects a missing course id', async () => {
    // @ts-expect-error courseId is required
    await expect(at(published).startList.byCourse({})).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });
});
