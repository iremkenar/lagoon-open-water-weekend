import type { Course, Entrant, EventInfo, Result, Session, UntimedFinisher } from './domain';

export interface Store {
  getEvent(): EventInfo;
  listCourses(): Course[];
  listSessions(): Session[];
  listResults(): Result[];
  listEntrants(): Entrant[];
  listUntimedFinishers(): UntimedFinisher[];
}

export interface Context {
  store: Store;
  now: () => Date;
}
