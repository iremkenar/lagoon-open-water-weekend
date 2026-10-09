import type { Server } from 'node:http';
import { appRouter, type Store } from '@lagoon/router';
import { createHTTPServer } from '@trpc/server/adapters/standalone';

export function createApiServer(store: Store): Server {
  return createHTTPServer({
    router: appRouter,
    createContext: () => ({ store }),
  });
}
