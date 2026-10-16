import { z } from 'zod';
import { courseStatus, courseStatusSchema } from './course-status';
import { courseSchema, type Course } from './courses';
import type { EventInfo } from './event';
import { zonedInstant } from './schedule-time';
import type { Session } from './schemas';

export function sessionStart(event: EventInfo, session: Session): string | null {
  return session.time === null
    ? null
    : zonedInstant(event.days[session.day], session.time, event.timeZone);
}

export function courseStart(
  event: EventInfo,
  sessions: Session[],
  courseId: string,
): string | null {
  const starts = sessions
    .filter((session) => session.courseId === courseId)
    .map((session) => sessionStart(event, session))
    .filter((start): start is string => start !== null)
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return starts[0] ?? null;
}

export const courseViewSchema = courseSchema.safeExtend({
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  status: courseStatusSchema.nullable(),
});
export type CourseView = z.infer<typeof courseViewSchema>;

export function toCourseView(
  course: Course,
  event: EventInfo,
  sessions: Session[],
  now: Date,
): CourseView {
  const startsAt = courseStart(event, sessions, course.id);
  const status =
    startsAt === null
      ? null
      : courseStatus({ startsAt, timeLimitSeconds: course.timeLimitSeconds }, now);
  return { ...course, startsAt, status };
}
