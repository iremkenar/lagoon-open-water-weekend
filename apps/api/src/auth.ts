import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  clearedSessionCookies,
  isSecureRequest,
  readCookie,
  refreshCookie,
  sessionCookies,
} from './cookies';
import { resolveSession } from './session';
import type { TokenService } from './tokens';

type Handler = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

function send(
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string | string[]> = {},
): void {
  if (body === undefined) {
    response.writeHead(status, headers).end();
    return;
  }
  response
    .writeHead(status, { 'content-type': 'application/json', ...headers })
    .end(JSON.stringify(body));
}

export function isAuthPath(url: string | undefined): boolean {
  const { pathname } = new URL(url ?? '/', 'http://api.local');
  return pathname === '/auth' || pathname.startsWith('/auth/');
}

export function createAuthHandler(options: {
  tokens: TokenService | undefined;
  trustProxy: boolean;
}): Handler {
  const { tokens, trustProxy } = options;

  const routes: Record<string, { method: string; run: Handler }> = {
    session: {
      method: 'GET',
      async run(request, response) {
        const session = await resolveSession(request, { tokens });
        if (session === null) send(response, 401, { error: 'Not signed in' });
        else send(response, 200, session);
      },
    },
    refresh: {
      method: 'POST',
      async run(request, response) {
        const secure = isSecureRequest(request, trustProxy);
        const presented = readCookie(request.headers.cookie, refreshCookie);
        const rotated = presented === null ? null : await tokens?.rotate(presented);
        if (rotated === null || rotated === undefined) {
          send(
            response,
            401,
            { error: 'Sign in again' },
            { 'set-cookie': clearedSessionCookies(secure) },
          );
          return;
        }
        send(response, 200, rotated.session, {
          'set-cookie': sessionCookies({
            access: rotated.access,
            refresh: rotated.refresh,
            secure,
          }),
        });
      },
    },
    logout: {
      method: 'POST',
      async run(request, response) {
        const presented = readCookie(request.headers.cookie, refreshCookie);
        if (presented !== null) await tokens?.revoke(presented);
        send(response, 204, undefined, {
          'set-cookie': clearedSessionCookies(isSecureRequest(request, trustProxy)),
        });
      },
    },
    login: {
      method: 'GET',
      run: async (_request, response) => send(response, 501, { error: 'Not implemented' }),
    },
    callback: {
      method: 'GET',
      run: async (_request, response) => send(response, 501, { error: 'Not implemented' }),
    },
  };
  const needsTokens = new Set(['session', 'refresh', 'logout']);

  return async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://api.local');
    const name = pathname.slice('/auth/'.length);
    const route = Object.hasOwn(routes, name) ? routes[name] : undefined;
    if (route === undefined) {
      send(response, 404, { error: 'Unknown route' });
      return;
    }
    if (request.method !== route.method) {
      send(response, 405, { error: 'Method not allowed' }, { allow: route.method });
      return;
    }
    if (tokens === undefined && needsTokens.has(name)) {
      send(response, 503, { error: 'Sessions are not configured' });
      return;
    }
    await route.run(request, response);
  };
}
