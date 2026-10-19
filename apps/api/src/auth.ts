import type { IncomingMessage, ServerResponse } from 'node:http';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import type { Auth } from './better-auth';
import { accessCookieHeader, clearedAccessCookie, isSecureRequest } from './cookies';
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

export function isSessionRead(url: string | undefined): boolean {
  return new URL(url ?? '/', 'http://api.local').pathname === '/auth/session';
}

export function createAuthHandler(options: {
  tokens: TokenService | undefined;
  trustProxy: boolean;
  auth?: Auth | undefined;
  organizerLogins?: readonly string[] | undefined;
}): Handler {
  const { tokens, trustProxy, auth, organizerLogins = [] } = options;
  const delegate = auth === undefined ? undefined : toNodeHandler(auth);

  const routes: Record<string, { method: string; run: Handler }> = {
    session: {
      method: 'GET',
      async run(request, response) {
        const session = await resolveSession(request, { tokens });
        if (session === null) send(response, 401, { error: 'Not signed in' });
        else send(response, 200, session);
      },
    },
    access: {
      method: 'POST',
      async run(request, response) {
        const secure = isSecureRequest(request, trustProxy);
        const current = await auth?.api.getSession({ headers: fromNodeHeaders(request.headers) });
        const login = current?.user.name;
        if (login === undefined || !organizerLogins.includes(login.toLowerCase())) {
          send(
            response,
            401,
            { error: 'Sign in again' },
            { 'set-cookie': clearedAccessCookie(secure) },
          );
          return;
        }
        const session = { login, role: 'organizer' } as const;
        const access = await tokens?.issueAccess(session);
        send(response, 200, session, {
          'set-cookie': accessCookieHeader(access ?? '', secure),
        });
      },
    },
    logout: {
      method: 'POST',
      async run(request, response) {
        const secure = isSecureRequest(request, trustProxy);
        const ended = await auth?.api.signOut({
          headers: fromNodeHeaders(request.headers),
          asResponse: true,
        });
        send(response, 204, undefined, {
          'set-cookie': [...(ended?.headers.getSetCookie() ?? []), clearedAccessCookie(secure)],
        });
      },
    },
  };
  const needsTokens = new Set(['session', 'access']);
  const needsAuth = new Set(['access', 'logout']);

  return async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://api.local');
    const name = pathname.slice('/auth/'.length);
    const route = Object.hasOwn(routes, name) ? routes[name] : undefined;
    if (route === undefined) {
      if (delegate === undefined) send(response, 503, { error: 'Sign-in is not configured' });
      else await delegate(request, response);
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
    if (auth === undefined && needsAuth.has(name)) {
      send(response, 503, { error: 'Sign-in is not configured' });
      return;
    }
    await route.run(request, response);
  };
}
