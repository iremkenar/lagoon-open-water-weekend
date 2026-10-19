import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type Server,
  type ServerResponse,
} from 'node:http';

export interface FakeOAuthProviderOptions {
  clientId: string;
  clientSecret: string;
  logins: readonly string[];
  basePath?: string;
}

export const demoProviderPath = '/demo-oauth';

interface IssuedCode {
  login: string;
  challenge: string;
  redirectUri: string;
}

function sameText(expected: string, presented: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(presented);
  return a.length === b.length && timingSafeEqual(a, b);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function reply(response: ServerResponse, status: number, body: string, type = 'text/plain') {
  response.writeHead(status, { 'content-type': type }).end(body);
}

function replyJson(response: ServerResponse, status: number, body: unknown) {
  reply(response, status, JSON.stringify(body), 'application/json');
}

async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

export function createFakeOAuthHandler(options: FakeOAuthProviderOptions): RequestListener {
  const { clientId, clientSecret, logins, basePath = '' } = options;
  const codes = new Map<string, IssuedCode>();
  const tokens = new Map<string, string>();

  function validAuthorizeRequest(query: URLSearchParams): boolean {
    return (
      query.get('response_type') === 'code' &&
      query.get('client_id') === clientId &&
      query.get('code_challenge_method') === 'S256' &&
      (query.get('code_challenge') ?? '') !== '' &&
      (query.get('redirect_uri') ?? '') !== ''
    );
  }

  function authorizePage(query: URLSearchParams, response: ServerResponse) {
    if (!validAuthorizeRequest(query)) return reply(response, 400, 'Invalid authorize request');
    const links = logins.map((login) => {
      const next = new URLSearchParams(query);
      next.set('login', login);
      const href = escapeHtml(`${basePath}/grant?${next}`);
      return `<li><a href="${href}">Sign in as ${escapeHtml(login)}</a></li>`;
    });
    return reply(
      response,
      200,
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Local sign-in</title></head><body><main><h1>Local sign-in</h1><p>Demonstration provider. Choose a login.</p><ul>${links.join('')}</ul></main></body></html>`,
      'text/html',
    );
  }

  function grant(query: URLSearchParams, response: ServerResponse) {
    const login = query.get('login') ?? '';
    if (!validAuthorizeRequest(query) || !logins.includes(login)) {
      return reply(response, 400, 'Invalid grant request');
    }
    const code = randomBytes(16).toString('base64url');
    const redirectUri = query.get('redirect_uri') ?? '';
    codes.set(code, { login, challenge: query.get('code_challenge') ?? '', redirectUri });
    let target: URL;
    try {
      target = new URL(redirectUri);
    } catch {
      return reply(response, 400, 'Invalid redirect address');
    }
    target.searchParams.set('code', code);
    target.searchParams.set('state', query.get('state') ?? '');
    return response.writeHead(302, { location: target.toString() }).end();
  }

  async function token(request: IncomingMessage, response: ServerResponse) {
    const form = await readForm(request);
    if (
      form.get('client_id') !== clientId ||
      !sameText(clientSecret, form.get('client_secret') ?? '')
    ) {
      return replyJson(response, 401, { error: 'invalid_client' });
    }
    const issued = codes.get(form.get('code') ?? '');
    codes.delete(form.get('code') ?? '');
    const verifierChallenge = createHash('sha256')
      .update(form.get('code_verifier') ?? '')
      .digest('base64url');
    if (
      issued === undefined ||
      !sameText(issued.challenge, verifierChallenge) ||
      issued.redirectUri !== form.get('redirect_uri')
    ) {
      return replyJson(response, 400, { error: 'invalid_grant' });
    }
    const accessToken = randomBytes(24).toString('base64url');
    tokens.set(accessToken, issued.login);
    return replyJson(response, 200, { access_token: accessToken, token_type: 'bearer' });
  }

  function user(request: IncomingMessage, response: ServerResponse) {
    const presented = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '')?.[1] ?? '';
    const login = tokens.get(presented);
    if (login === undefined) return replyJson(response, 401, { message: 'Bad credentials' });
    return replyJson(response, 200, { login });
  }

  return (request, response) => {
    const { pathname: fullPath, searchParams } = new URL(
      request.url ?? '/',
      'http://provider.local',
    );
    if (!fullPath.startsWith(`${basePath}/`)) return reply(response, 404, 'Not found');
    const pathname = fullPath.slice(basePath.length);
    if (request.method === 'GET' && pathname === '/authorize')
      return authorizePage(searchParams, response);
    if (request.method === 'GET' && pathname === '/grant') return grant(searchParams, response);
    if (request.method === 'POST' && pathname === '/token') {
      token(request, response).catch(() => reply(response, 500, 'Server error'));
      return;
    }
    if (request.method === 'GET' && pathname === '/user') return user(request, response);
    return reply(response, 404, 'Not found');
  };
}

export function createFakeOAuthProvider(options: FakeOAuthProviderOptions): Server {
  return createServer(createFakeOAuthHandler(options));
}
