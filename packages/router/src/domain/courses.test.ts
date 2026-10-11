import { describe, expect, it } from 'vitest';
import { courseSchema, statusForFinish, type Course } from './courses';

const course: Course = {
  id: 'c1',
  title: { tr: 'Deneme parkuru', en: 'Test course' },
  description: { tr: 'Bir deneme parkuru', en: 'A test course' },
  startLocation: { tr: 'Plaj', en: 'Beach' },
  finishLocation: { tr: 'Plaj', en: 'Beach' },
  distanceMeters: 1500,
  timeLimitSeconds: 4500,
  minimumAge: 14,
  maximumAge: null,
  mandatoryBuoy: false,
  timed: true,
};

describe('courseSchema', () => {
  it.each(['title', 'description', 'startLocation', 'finishLocation'] as const)(
    'requires %s in both languages',
    (field) => {
      expect(courseSchema.safeParse({ ...course, [field]: { en: 'Only English' } }).success).toBe(
        false,
      );
    },
  );

  it('accepts a timed course with a time limit', () => {
    expect(courseSchema.safeParse(course).success).toBe(true);
  });

  it('accepts an untimed course without a time limit', () => {
    const kids = { ...course, timed: false, timeLimitSeconds: null, minimumAge: 6, maximumAge: 12 };
    expect(courseSchema.safeParse(kids).success).toBe(true);
  });

  it.each([
    ['a non-positive distance', { distanceMeters: 0 }],
    ['a non-positive time limit', { timeLimitSeconds: 0 }],
    ['a negative minimum age', { minimumAge: -1 }],
    ['a maximum age below the minimum age', { maximumAge: 10 }],
    ['a time limit on an untimed course', { timed: false }],
  ])('rejects %s', (_label, change) => {
    expect(courseSchema.safeParse({ ...course, ...change }).success).toBe(false);
  });
});

describe('statusForFinish', () => {
  it('is finished below the time limit', () => {
    expect(statusForFinish(4499, course)).toBe('finished');
  });

  it('is finished exactly at the time limit', () => {
    expect(statusForFinish(4500, course)).toBe('finished');
  });

  it('is OTL one second over the time limit', () => {
    expect(statusForFinish(4501, course)).toBe('OTL');
  });

  it('is finished on a course without a time limit', () => {
    expect(statusForFinish(999999, { ...course, timeLimitSeconds: null })).toBe('finished');
  });
});

describe('courseSchema refinements', () => {
  it('reports the maximum age when it is below the minimum age', () => {
    const result = courseSchema.safeParse({ ...course, maximumAge: 10 });
    expect(result.error?.issues.map((i) => i.path)).toEqual([['maximumAge']]);
  });

  it('reports the time limit when an untimed course has one', () => {
    const result = courseSchema.safeParse({ ...course, timed: false });
    expect(result.error?.issues.map((i) => i.path)).toEqual([['timeLimitSeconds']]);
  });

  it('reports both when both rules are broken', () => {
    const result = courseSchema.safeParse({ ...course, timed: false, maximumAge: 10 });
    expect(result.error?.issues.map((i) => i.path).sort()).toEqual([
      ['maximumAge'],
      ['timeLimitSeconds'],
    ]);
  });
});
