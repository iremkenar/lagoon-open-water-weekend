import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { toNodeHandler } from 'better-auth/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAuth, deniedError } from './better-auth';
import { createTestDatabase } from './db/test-database.test-helper';
import { createFakeOAuthProvider } from './fake-oauth-provider';

const siteOrigin = 'http://cms.test';
const fakeSecret = 'fake-auth-secret-fake-auth-secret-00';

const provider = createFakeOAuthProvider({
  clientId: 'fake-client-id',
  clientSecret: 'fake-client-secret',
  logins: ['Test-Organizer', 'test-visitor', 'x@y'],
});
const db = createTestDatabase();
const organizerLogins = ['test-organizer'];

let providerUrl = '';
let apiUrl = '';
let api: Server;

beforeAll(async () => {
  await new Promise<void>((resolve) => provider.listen(0, '127.0.0.1', resolve));
  providerUrl = `http://127.0.0.1:${(provider.address() as AddressInfo).port}`;
  const auth = createAuth({
    db,
    secret: fakeSecret,
    baseURL: siteOrigin,
    trustedOrigins: [siteOrigin],
    oauth: {
      authorizeUrl: `${providerUrl}/authorize`,
      tokenUrl: `${providerUrl}/token`,
      userUrl: `${providerUrl}/user`,
      clientId: 'fake-client-id',
      clientSecret: 'fake-client-secret',
      redirectUri: `${siteOrigin}/auth/callback/provider`,
      organizerLogins,
    },
  });
  const handle = toNodeHandler(auth);
  api = createServer((request, response) => void handle(request, response));
  await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
  apiUrl = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => provider.close(() => resolve()));
  await new Promise<void>((resolve) => api.close(() => resolve()));
});

function cookiesOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

async function signIn(login: string) {
  const start = await fetch(`${apiUrl}/auth/sign-in/social`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: siteOrigin },
    body: JSON.stringify({
      provider: 'provider',
      callbackURL: '/editor',
      errorCallbackURL: '/editor',
    }),
  });
  const { url } = (await start.json()) as { url: string };
  const stateCookies = cookiesOf(start);
  const grant = await fetch(url.replace('/authorize', '/grant') + `&login=${login}`, {
    redirect: 'manual',
  });
  const callback = new URL(grant.headers.get('location') ?? '');
  const finished = await fetch(`${apiUrl}${callback.pathname}${callback.search}`, {
    headers: { cookie: stateCookies },
    redirect: 'manual',
  });
  return { finished, cookies: `${stateCookies}; ${cookiesOf(finished)}` };
}

describe('Better Auth on node:http with the fake provider', () => {
  it('signs a login in and creates a user with a placeholder email', async () => {
    const { finished, cookies } = await signIn('Test-Organizer');

    expect(finished.status).toBe(302);
    expect(finished.headers.get('location')).toBe('/editor');
    const session = await fetch(`${apiUrl}/auth/get-session`, { headers: { cookie: cookies } });
    const body = (await session.json()) as { user: { name: string; email: string } };
    expect(body.user.name).toBe('Test-Organizer');
    expect(body.user.email).toBe('test-organizer@users.invalid');
  });

  it('turns a login that is not on the organizer list away with its own error', async () => {
    const { finished, cookies } = await signIn('test-visitor');

    expect(finished.status).toBe(302);
    expect(finished.headers.get('location')).toBe(`/editor?error=${deniedError}`);
    const session = await fetch(`${apiUrl}/auth/get-session`, { headers: { cookie: cookies } });
    expect(await session.json()).toBeNull();
    const users = db.$client.prepare("select count(*) as n from user where name = 'test-visitor'");
    expect((users.get() as { n: number }).n).toBe(0);
  });

  it('reports a provider failure with a different error', async () => {
    const start = await fetch(`${apiUrl}/auth/sign-in/social`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: siteOrigin },
      body: JSON.stringify({
        provider: 'provider',
        callbackURL: '/editor',
        errorCallbackURL: '/editor',
      }),
    });
    const stateCookies = cookiesOf(start);
    const finished = await fetch(`${apiUrl}/auth/callback/provider?code=bad&state=bad`, {
      headers: { cookie: stateCookies },
      redirect: 'manual',
    });

    expect(finished.status).toBe(302);
    const location = finished.headers.get('location') ?? '';
    expect(location).toContain('error=');
    expect(location).not.toContain(deniedError);
  });

  it('turns a login with unusual characters away and keeps no user', async () => {
    const { finished, cookies } = await signIn('x@y');

    expect(finished.headers.get('location')).toContain('error=');
    expect(cookies).not.toContain('lagoon.session_token');
    const users = db.$client.prepare("select count(*) as n from user where name = 'x@y'");
    expect((users.get() as { n: number }).n).toBe(0);
  });

  it('gives no session to a known user who has left the organizer list', async () => {
    organizerLogins.length = 0;
    try {
      const { finished, cookies } = await signIn('Test-Organizer');

      expect(finished.headers.get('location')).toBe('/editor?error=unable_to_create_session');
      expect(cookies).not.toContain('lagoon.session_token');
    } finally {
      organizerLogins.push('test-organizer');
    }
  });
});
