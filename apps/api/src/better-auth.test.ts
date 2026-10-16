import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { toNodeHandler } from 'better-auth/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAuth } from './better-auth';
import { createTestDatabase } from './db/test-database.test-helper';
import { createFakeOAuthProvider } from './fake-oauth-provider';

const siteOrigin = 'http://cms.test';
const fakeSecret = 'fake-auth-secret-fake-auth-secret-00';

const provider = createFakeOAuthProvider({
  clientId: 'fake-client-id',
  clientSecret: 'fake-client-secret',
  logins: ['Test-Organizer', 'test-visitor'],
});
const db = createTestDatabase();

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
      organizerLogins: ['test-organizer'],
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
    body: JSON.stringify({ provider: 'provider', callbackURL: '/editor' }),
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
});
