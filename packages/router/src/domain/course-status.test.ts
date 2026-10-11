import { describe, expect, it } from 'vitest';
import { courseStatus, courseStatusSchema, untimedWindowSeconds } from './course-status';

const startsAt = '2027-05-29T08:30:00+03:00';
const timeLimitSeconds = 4500;
const at = (iso: string) => new Date(iso);

describe('courseStatus', () => {
  it('is upcoming before the start', () => {
    expect(courseStatus({ startsAt, timeLimitSeconds }, at('2027-05-29T08:29:59+03:00'))).toBe(
      'upcoming',
    );
  });

  it('is in progress from the start', () => {
    expect(courseStatus({ startsAt, timeLimitSeconds }, at(startsAt))).toBe('in-progress');
  });

  it('is in progress until the time limit has passed', () => {
    expect(courseStatus({ startsAt, timeLimitSeconds }, at('2027-05-29T09:44:59+03:00'))).toBe(
      'in-progress',
    );
  });

  it('is finished once the time limit has passed', () => {
    expect(courseStatus({ startsAt, timeLimitSeconds }, at('2027-05-29T09:45:00+03:00'))).toBe(
      'finished',
    );
  });

  it('uses a fixed window for a course without a time limit', () => {
    const course = { startsAt, timeLimitSeconds: null };
    const end = new Date(new Date(startsAt).getTime() + untimedWindowSeconds * 1000);
    expect(courseStatus(course, new Date(end.getTime() - 1000))).toBe('in-progress');
    expect(courseStatus(course, end)).toBe('finished');
  });

  it('refuses a start that is not a date instead of calling the course finished', () => {
    expect(() => courseStatus({ startsAt: 'soon', timeLimitSeconds: null }, new Date())).toThrow(
      RangeError,
    );
  });

  it('lists exactly the three states', () => {
    expect(courseStatusSchema.options).toEqual(['upcoming', 'in-progress', 'finished']);
  });
});
