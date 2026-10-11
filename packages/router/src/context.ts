import type { Entrant, Result, Session } from './domain';

export interface Store {
  listSessions(): Session[];
  listResults(): Result[];
  listEntrants(): Entrant[];
}

export interface Context {
  store: Store;
}
