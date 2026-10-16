import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultHost } from './config';
import { createFakeOAuthProvider } from './fake-oauth-provider';
import { createApiServer, type ApiServerOptions } from './server';
import { createTestDatabase } from './db/test-database.test-helper';
import { createStore } from './store';

const clientId = 'fake-client-id';
const clientSecret = 'fake-client-secret';
const redirectUri = 'http://cms.test/auth/callback';
const secret = 'fake-test-secret-fake-test-secret';

const open: (() => Promise<void>)[] = [];

function listen(server: ReturnType<typeof createApiServer>): Promise<string> {
  return new Promise((resolve) =>
    server.listen(0, defaultHost, () => {
      open.push(() => new Promise<void>((done) => server.close(() => done())));
      resolve(`http://${defaultHost}:${(server.address() as AddressInfo).port}`);
    }),
  );
}

async function startPair(
  overrides: { secret?: string; organizers?: string[] } = {},
  api: ApiServerOptions = {},
) {
  const provider = createFakeOAuthProvider({
    clientId,
    clientSecret,
    logins: ['test-organizer', 'Test-Visitor'],
  });
  const providerUrl = await listen(provider);
  const url = await listen(
    createApiServer(createStore(createTestDatabase()), {
      jwtSecret: secret,
      allowedOrigins: ['http://cms.test'],
      oauth: {
        authorizeUrl: `${providerUrl}/authorize`,
        tokenUrl: `${providerUrl}/token`,
        userUrl: `${providerUrl}/user`,
        clientId,
        clientSecret: overrides.secret ?? clientSecret,
        redirectUri,
        organizerLogins: overrides.organizers ?? ['test-organizer'],
      },
      ...api,
    }),
  );
  return { url, providerUrl };
}

afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()));
});

async function startLogin(url: string) {
  const login = await fetch(`${url}/auth/login`, { redirect: 'manual' });
  const authorize = new URL(login.headers.get('location') ?? '');
  const cookie = (login.headers.getSetCookie()[0] ?? '').split(';')[0] ?? '';
  return { login, authorize, cookie };
}

async function chooseLogin(authorize: URL, login: string): Promise<URL> {
  const query = new URLSearchParams(authorize.search);
  query.set('login', login);
  const granted = await fetch(`${authorize.origin}/grant?${query}`, { redirect: 'manual' });
  return new URL(granted.headers.get('location') ?? '');
}

async function callback(url: string, returned: URL, cookie: string) {
  return fetch(`${url}/auth/callback${returned.search}`, {
    redirect: 'manual',
    headers: { cookie },
  });
}

describe('sign-in start', () => {
  it('redirects to the provider with state and an S256 challenge and keeps the secrets in a short-lived httpOnly cookie', async () => {
    const { url, providerUrl } = await startPair();
    const { login, authorize } = await startLogin(url);

    expect(login.status).toBe(302);
    expect(authorize.origin + authorize.pathname).toBe(`${providerUrl}/authorize`);
    expect(Object.fromEntries(authorize.searchParams)).toMatchObject({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge_method: 'S256',
    });
    expect(authorize.searchParams.get('state')?.length).toBeGreaterThanOrEqual(16);
    expect(authorize.searchParams.get('code_challenge')?.length).toBe(43);

    const [cookie] = login.headers.getSetCookie();
    expect(cookie).toMatch(/^lagoon_oauth=[\w-]+\.[\w-]+; /);
    expect(cookie).toContain('Path=/auth');
    expect(cookie).toContain('Max-Age=600');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain(authorize.searchParams.get('code_challenge') ?? 'x');
  });

  it('uses a new state and verifier each time', async () => {
    const { url } = await startPair();
    const first = await startLogin(url);
    const second = await startLogin(url);
    expect(first.authorize.searchParams.get('state')).not.toBe(
      second.authorize.searchParams.get('state'),
    );
    expect(first.cookie).not.toBe(second.cookie);
  });

  it('answers 503 when no provider is configured', async () => {
    const server = createApiServer(createStore(createTestDatabase()), { jwtSecret: secret });
    const url = await listen(server);
    expect((await fetch(`${url}/auth/login`, { redirect: 'manual' })).status).toBe(503);
    expect((await fetch(`${url}/auth/callback`, { redirect: 'manual' })).status).toBe(503);
  });
});

describe('sign-in callback', () => {
  it('signs an allowlisted login in with access and refresh cookies and clears the sign-in cookie', async () => {
    const { url } = await startPair();
    const { authorize, cookie } = await startLogin(url);
    const response = await callback(url, await chooseLogin(authorize, 'test-organizer'), cookie);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/editor');
    const cookies = response.headers.getSetCookie();
    expect(cookies.map((c) => c.split('=')[0])).toEqual([
      'lagoon_access',
      'lagoon_refresh',
      'lagoon_oauth',
    ]);
    expect(cookies[2]).toContain('Max-Age=0');

    const access = cookies[0]?.split(';')[0] ?? '';
    const session = await fetch(`${url}/auth/session`, { headers: { cookie: access } });
    expect(await session.json()).toEqual({ login: 'test-organizer', role: 'organizer' });
  });

  it('compares logins without regard to case', async () => {
    const { url } = await startPair({ organizers: ['test-visitor'] });
    const { authorize, cookie } = await startLogin(url);
    const response = await callback(url, await chooseLogin(authorize, 'Test-Visitor'), cookie);
    expect(response.headers.get('location')).toBe('/editor');
  });

  it('turns away a login that is not on the allowlist without cookies', async () => {
    const { url } = await startPair();
    const { authorize, cookie } = await startLogin(url);
    const response = await callback(url, await chooseLogin(authorize, 'Test-Visitor'), cookie);
    expect(response.headers.get('location')).toBe('/editor?signin=denied');
    expect(response.headers.getSetCookie().map((c) => c.split('=')[0])).toEqual(['lagoon_oauth']);
  });

  it('refuses a state that does not match the cookie', async () => {
    const { url } = await startPair();
    const { authorize, cookie } = await startLogin(url);
    const returned = await chooseLogin(authorize, 'test-organizer');
    returned.searchParams.set('state', 'forged-state');
    const response = await callback(url, returned, cookie);
    expect(response.headers.get('location')).toBe('/editor?signin=failed');
    expect(response.headers.getSetCookie().some((c) => c.startsWith('lagoon_access'))).toBe(false);
  });

  it('refuses a callback without the sign-in cookie or without a code', async () => {
    const { url } = await startPair();
    const { authorize, cookie } = await startLogin(url);
    const returned = await chooseLogin(authorize, 'test-organizer');
    expect((await callback(url, returned, '')).headers.get('location')).toBe(
      '/editor?signin=failed',
    );
    const noCode = new URL(returned);
    noCode.searchParams.delete('code');
    expect((await callback(url, noCode, cookie)).headers.get('location')).toBe(
      '/editor?signin=failed',
    );
  });

  it('refuses a code that is used a second time', async () => {
    const { url } = await startPair();
    const { authorize, cookie } = await startLogin(url);
    const returned = await chooseLogin(authorize, 'test-organizer');
    expect((await callback(url, returned, cookie)).headers.get('location')).toBe('/editor');
    expect((await callback(url, returned, cookie)).headers.get('location')).toBe(
      '/editor?signin=failed',
    );
  });

  it('fails when the provider rejects the client secret', async () => {
    const { url } = await startPair({ secret: 'wrong-fake-secret' });
    const { authorize, cookie } = await startLogin(url);
    const response = await callback(url, await chooseLogin(authorize, 'test-organizer'), cookie);
    expect(response.headers.get('location')).toBe('/editor?signin=failed');
  });
});
