import type { Result, Session } from './domain';

export interface Store {
  listSessions(): Session[];
  listResults(): Result[];
}

export interface Context {
  store: Store;
}
