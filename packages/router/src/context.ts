import type { Result, Session } from './domain';

// The router never owns data. Whoever hosts it supplies a store through the context.
export interface Store {
  listSessions(): Session[];
  listResults(): Result[];
}

export interface Context {
  store: Store;
}
