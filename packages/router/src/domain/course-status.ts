import { z } from 'zod';

export const courseStatusSchema = z.enum(['upcoming', 'in-progress', 'finished']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

export const untimedWindowSeconds = 3600;

export function courseStatus(
  course: { startsAt: string; timeLimitSeconds: number | null },
  now: Date,
): CourseStatus {
  const start = Date.parse(course.startsAt);
  if (Number.isNaN(start)) throw new RangeError(`Invalid course start "${course.startsAt}"`);
  const end = start + (course.timeLimitSeconds ?? untimedWindowSeconds) * 1000;
  if (now.getTime() < start) return 'upcoming';
  return now.getTime() < end ? 'in-progress' : 'finished';
}
