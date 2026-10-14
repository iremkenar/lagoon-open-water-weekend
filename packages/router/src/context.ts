import type { Course, Entrant, EventInfo, Result, Session, UntimedFinisher } from './domain';

export interface Store {
  getEvent(): EventInfo;
  listCourses(): Course[];
  listSessions(): Session[];
  listResults(): Result[];
  listEntrants(): Entrant[];
  listUntimedFinishers(): UntimedFinisher[];
  updateEntrant(entrant: Entrant): boolean;
  updateResult(result: Result): boolean;
}

export interface Context {
  store: Store;
  now: () => Date;
  operatorToken?: string | null | undefined;
  requestToken?: string | null | undefined;
}
