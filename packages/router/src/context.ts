import type { Course, Entrant, EventInfo, Result, Session } from './domain';

export interface Store {
  getEvent(): EventInfo;
  listCourses(): Course[];
  listSessions(): Session[];
  listResults(): Result[];
  listEntrants(): Entrant[];
}

export interface Context {
  store: Store;
  now: () => Date;
}
