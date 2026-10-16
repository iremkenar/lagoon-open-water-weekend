import { z } from 'zod';
import type { ResultStatus } from '../status';
import { localizedTextSchema } from './localized';

export const courseSchema = z
  .object({
    id: z.string(),
    title: localizedTextSchema,
    description: localizedTextSchema,
    startLocation: localizedTextSchema,
    finishLocation: localizedTextSchema,
    distanceMeters: z.number().int().positive(),
    timeLimitSeconds: z.number().int().positive().nullable(),
    minimumAge: z.number().int().nonnegative(),
    maximumAge: z.number().int().nonnegative().nullable(),
    mandatoryBuoy: z.boolean(),
    timed: z.boolean(),
    teams: z.boolean(),
  })
  .refine((c) => c.maximumAge === null || c.maximumAge >= c.minimumAge, {
    message: 'The maximum age cannot be below the minimum age',
    path: ['maximumAge'],
  })
  .refine((c) => c.timed || c.timeLimitSeconds === null, {
    message: 'An untimed course cannot have a time limit',
    path: ['timeLimitSeconds'],
  })
  .refine((c) => c.timed || !c.teams, {
    message: 'A team course must be timed',
    path: ['teams'],
  });
export type Course = z.infer<typeof courseSchema>;

export type CourseFormat = 'timed' | 'untimed' | 'teams';

export function courseFormat(course: Course): CourseFormat {
  if (course.teams) return 'teams';
  return course.timed ? 'timed' : 'untimed';
}

export function matchCourseFormat<T>(
  course: Course,
  handlers: { [K in CourseFormat]: () => T },
): T {
  return handlers[courseFormat(course)]();
}

export function statusForFinish(finishSeconds: number, course: Course): ResultStatus {
  const overLimit = course.timeLimitSeconds !== null && finishSeconds > course.timeLimitSeconds;
  return overLimit ? 'OTL' : 'finished';
}
