import type { Server } from 'node:http';
import { appRouter, type Store } from '@lagoon/router';
import { createHTTPServer } from '@trpc/server/adapters/standalone';

// The server owns the store and hands it to the router through the context.
export function createApiServer(store: Store): Server {
  return createHTTPServer({
    router: appRouter,
    createContext: () => ({ store }),
  });
}
