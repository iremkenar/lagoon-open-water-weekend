import type { Server } from 'node:http';
import { appRouter, type Store } from '@lagoon/router';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { setTimeout as sleep } from 'node:timers/promises';

export interface ApiServerOptions {
  now?: Date;
  delayMs?: number;
  operatorToken?: string;
}

function bearerToken(header: string | undefined): string | null {
  const match = /^Bearer (\S+)$/.exec(header ?? '');
  return match?.[1] ?? null;
}

export function createApiServer(store: Store, options: ApiServerOptions = {}): Server {
  const { now, delayMs = 0, operatorToken } = options;
  return createHTTPServer({
    router: appRouter,
    createContext: async ({ req }) => {
      if (delayMs > 0) await sleep(delayMs);
      return {
        store,
        now: () => now ?? new Date(),
        operatorToken: operatorToken ?? null,
        requestToken: bearerToken(req.headers.authorization),
      };
    },
  });
}
