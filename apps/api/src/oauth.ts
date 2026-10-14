import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { OAuthSettings } from './config';
import {
  clearedOauthCookie,
  isSecureRequest,
  oauthCookie,
  oauthStateCookie,
  readCookie,
  sessionCookies,
} from './cookies';
import type { TokenService } from './tokens';

type Handler = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

export const signedInPath = '/editor';
const providerTimeoutMs = 5000;
const loginPattern = /^[A-Za-z0-9._-]{1,100}$/;

function sameText(expected: string, presented: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(presented);
  return a.length === b.length && timingSafeEqual(a, b);
}

function redirect(response: ServerResponse, location: string, cookies: string[] = []): void {
  response.writeHead(302, { location, 'set-cookie': cookies }).end();
}

async function fetchProviderLogin(settings: OAuthSettings, code: string, verifier: string) {
  const exchange = await fetch(settings.tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      code,
      code_verifier: verifier,
      redirect_uri: settings.redirectUri,
    }),
    signal: AbortSignal.timeout(providerTimeoutMs),
  });
  if (!exchange.ok) return null;
  const { access_token: accessToken } = (await exchange.json()) as { access_token?: unknown };
  if (typeof accessToken !== 'string' || accessToken === '') return null;

  const profile = await fetch(settings.userUrl, {
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: 'application/json',
      'user-agent': 'lagoon-api',
    },
    signal: AbortSignal.timeout(providerTimeoutMs),
  });
  if (!profile.ok) return null;
  const { login } = (await profile.json()) as { login?: unknown };
  return typeof login === 'string' && loginPattern.test(login) ? login : null;
}

export function createOAuthHandlers(options: {
  settings: OAuthSettings;
  tokens: TokenService;
  trustProxy: boolean;
}): { login: Handler; callback: Handler } {
  const { settings, tokens, trustProxy } = options;
  const allowed = new Set(settings.organizerLogins);

  return {
    async login(request, response) {
      const state = randomBytes(16).toString('base64url');
      const verifier = randomBytes(32).toString('base64url');
      const challenge = createHash('sha256').update(verifier).digest('base64url');
      const target = new URL(settings.authorizeUrl);
      target.search = new URLSearchParams({
        response_type: 'code',
        client_id: settings.clientId,
        redirect_uri: settings.redirectUri,
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      }).toString();
      const secure = isSecureRequest(request, trustProxy);
      redirect(response, target.toString(), [oauthStateCookie(`${state}.${verifier}`, secure)]);
    },

    async callback(request, response) {
      const secure = isSecureRequest(request, trustProxy);
      const query = new URL(request.url ?? '/', 'http://api.local').searchParams;
      const saved = readCookie(request.headers.cookie, oauthCookie)?.split('.') ?? [];
      const [state, verifier] = saved;
      const code = query.get('code');
      const clear = clearedOauthCookie(secure);
      const failed = () => redirect(response, `${signedInPath}?signin=failed`, [clear]);

      if (
        saved.length !== 2 ||
        state === undefined ||
        verifier === undefined ||
        code === null ||
        code === '' ||
        !sameText(state, query.get('state') ?? '')
      ) {
        failed();
        return;
      }

      let login: string | null;
      try {
        login = await fetchProviderLogin(settings, code, verifier);
      } catch {
        login = null;
      }
      if (login === null) {
        failed();
        return;
      }
      if (!allowed.has(login.toLowerCase())) {
        redirect(response, `${signedInPath}?signin=denied`, [clear]);
        return;
      }
      const session = { login, role: 'organizer' } as const;
      const cookies = sessionCookies({
        access: await tokens.issueAccess(session),
        refresh: await tokens.issueRefresh(session),
        secure,
      });
      redirect(response, signedInPath, [...cookies, clear]);
    },
  };
}
