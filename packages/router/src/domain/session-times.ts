import type { EventInfo } from './event';
import { zonedInstant } from './schedule-time';
import type { Session } from './schemas';

function problemWith(event: EventInfo, session: Session): string | null {
  if (session.time === null) return null;
  try {
    zonedInstant(event.days[session.day], session.time, event.timeZone);
    return null;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return `Session ${session.id}: ${error.message}`;
  }
}

export function assertSessionsFitEvent(event: EventInfo, sessions: Session[]): void {
  const problems = sessions.flatMap((session) => problemWith(event, session) ?? []);
  if (problems.length > 0) throw new Error(problems.join('; '));
}
