import type { Server } from 'node:http';
import { appRouter, type Store } from '@lagoon/router';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { setTimeout as sleep } from 'node:timers/promises';

export interface ApiServerOptions {
  now?: Date;
  delayMs?: number;
}

export function createApiServer(store: Store, options: ApiServerOptions = {}): Server {
  const { now, delayMs = 0 } = options;
  return createHTTPServer({
    router: appRouter,
    createContext: async () => {
      if (delayMs > 0) await sleep(delayMs);
      return { store, now: () => now ?? new Date() };
    },
  });
}
