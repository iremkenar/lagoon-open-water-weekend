import { createServer, type IncomingMessage, type RequestListener, type Server } from 'node:http';
import { appRouter, type Store } from '@lagoon/shared';
import { createHTTPHandler } from '@trpc/server/adapters/standalone';
import { setTimeout as sleep } from 'node:timers/promises';
import { createAuthHandler, isAuthPath } from './auth';
import type { Auth } from './better-auth';
import { attachLive, type LiveSettings } from './live';
import { isSafeMethod, violatesCsrfRule } from './csrf';
import { clientKey, createRateLimiter } from './rate-limit';
import { resolveSession } from './session';
import { createTokenService } from './tokens';

export interface RateLimitSetting {
  limit: number;
  windowMs: number;
}

export interface DemoProviderMount {
  basePath: string;
  handler: RequestListener;
}

export interface ApiServerOptions {
  now?: Date | undefined;
  delayMs?: number | undefined;
  jwtSecret?: string | undefined;
  trustProxy?: boolean | undefined;
  allowedOrigins?: readonly string[] | undefined;
  auth?: Auth | undefined;
  organizerLogins?: readonly string[] | undefined;
  live?: Partial<LiveSettings> | undefined;
  demoProvider?: DemoProviderMount | undefined;
  rateLimits?: { auth?: RateLimitSetting; mutation?: RateLimitSetting } | undefined;
}

const defaultAuthLimit: RateLimitSetting = { limit: 30, windowMs: 60_000 };
const defaultMutationLimit: RateLimitSetting = { limit: 60, windowMs: 60_000 };

const healthPath = '/healthz';

const maxBodyBytes = 102_400;

function isUnder(basePath: string, url: string | undefined): boolean {
  return new URL(url ?? '/', 'http://api.local').pathname.startsWith(`${basePath}/`);
}

function isHealthCheck(url: string | undefined, method: string | undefined): boolean {
  if (method !== 'GET' && method !== 'HEAD') return false;
  return new URL(url ?? '/', 'http://api.local').pathname === healthPath;
}

function declaresOversizedBody(req: IncomingMessage): boolean {
  return Number(req.headers['content-length']) > maxBodyBytes;
}

export function createApiServer(store: Store, options: ApiServerOptions = {}): Server {
  const { now, delayMs = 0, jwtSecret, trustProxy = false } = options;
  const allowedOrigins = options.allowedOrigins ?? [];
  const tokens =
    jwtSecret === undefined
      ? undefined
      : createTokenService({ secret: jwtSecret, now: () => new Date() });
  const authLimiter = createRateLimiter({
    ...(options.rateLimits?.auth ?? defaultAuthLimit),
    now: Date.now,
  });
  const mutationLimiter = createRateLimiter({
    ...(options.rateLimits?.mutation ?? defaultMutationLimit),
    now: Date.now,
  });

  const handleTrpc = createHTTPHandler({
    router: appRouter,
    maxBodySize: maxBodyBytes,
    createContext: async ({ req }) => {
      if (delayMs > 0) await sleep(delayMs);
      return {
        store,
        now: () => now ?? new Date(),
        session: await resolveSession(req, { tokens }),
      };
    },
  });
  const handleAuth = createAuthHandler({
    tokens,
    trustProxy,
    auth: options.auth,
    organizerLogins: options.organizerLogins,
  });

  function limiterFor(url: string | undefined, method: string | undefined) {
    if (isAuthPath(url)) return authLimiter;
    return isSafeMethod(method) ? null : mutationLimiter;
  }

  const server = createServer((req, res) => {
    if (isHealthCheck(req.url, req.method)) {
      res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
      return;
    }
    if (options.demoProvider !== undefined && isUnder(options.demoProvider.basePath, req.url)) {
      options.demoProvider.handler(req, res);
      return;
    }
    if (declaresOversizedBody(req)) {
      res.writeHead(413, { connection: 'close' }).end('Request body too large');
      return;
    }
    const limiter = limiterFor(req.url, req.method);
    const verdict = limiter?.take(clientKey(req, trustProxy));
    if (verdict !== undefined && !verdict.allowed) {
      res
        .writeHead(429, { 'retry-after': String(verdict.retryAfterSeconds) })
        .end('Too many requests');
      return;
    }
    if (violatesCsrfRule(req, allowedOrigins)) {
      res.writeHead(403).end('Cross-origin request refused');
      return;
    }
    if (isAuthPath(req.url)) {
      handleAuth(req, res).catch(() => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      return;
    }
    handleTrpc(req, res);
  });

  attachLive(server, {
    allowedOrigins,
    trustProxy,
    results: () => store.listResults(),
    settings: options.live,
  });
  return server;
}
