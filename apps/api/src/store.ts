import {
  assertSessionsFitEvent,
  type Course,
  type EventInfo,
  type Session,
  type Store,
} from '@lagoon/shared';
import { courses, entrants, event, results, sessions, untimedFinishers } from './seed';

export interface StoreData {
  event: EventInfo;
  sessions: Session[];
  courses: Course[];
}

function replaceByBib<T extends { bib: number }>(rows: T[], next: T): boolean {
  const index = rows.findIndex((row) => row.bib === next.bib);
  if (index === -1) return false;
  rows[index] = next;
  return true;
}

export function createStore(data: Partial<StoreData> = {}): Store {
  const current = { event, sessions, courses, ...data };
  assertSessionsFitEvent(current.event, current.sessions);
  const currentResults = [...results];
  const currentEntrants = [...entrants];
  return {
    getEvent: () => current.event,
    listSessions: () => current.sessions,
    listCourses: () => current.courses,
    listResults: () => currentResults,
    listEntrants: () => currentEntrants,
    listUntimedFinishers: () => untimedFinishers,
    updateEntrant: (entrant) => replaceByBib(currentEntrants, entrant),
    updateResult: (result) => replaceByBib(currentResults, result),
  };
}
