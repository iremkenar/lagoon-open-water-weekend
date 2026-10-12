import { courseStart } from '../domain';
import type { Context } from '../context';

export function courseStartedAt(
  ctx: Context,
  courseId: string,
): { started: boolean; startsAt: string | null } {
  const startsAt = courseStart(ctx.store.getEvent(), ctx.store.listSessions(), courseId);
  const started = startsAt !== null && ctx.now().getTime() >= Date.parse(startsAt);
  return { started, startsAt };
}
