import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultHost } from './config';
import { createApiServer, type ApiServerOptions } from './server';
import { createTestDatabase } from './db/test-database.test-helper';
import { createStore } from './store';
import { createTokenService } from './tokens';
import { siteOrigin, startAuthFixture, type AuthFixture } from './auth-fixture.test-helper';

const secret = 'fake-test-secret-fake-test-secret';
const cmsOrigin = 'http://localhost:3001';
const tokens = createTokenService({ secret, now: () => new Date() });

const open: { close: () => Promise<void> }[] = [];

async function start(options: ApiServerOptions = {}): Promise<string> {
  const server = createApiServer(createStore(createTestDatabase()), {
    jwtSecret: secret,
    allowedOrigins: [cmsOrigin],
    ...options,
  });
  await new Promise<void>((resolve) => server.listen(0, defaultHost, resolve));
  open.push({
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  });
  return `http://${defaultHost}:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
  await Promise.all(open.splice(0).map((server) => server.close()));
});

async function accessCookie(role: 'organizer' | 'timing-operator' | 'marshal' | 'swimmer') {
  return `lagoon_access=${await tokens.issueAccess({ login: 'test-login', role })}`;
}

function post(url: string, headers: Record<string, string>, body = '{}') {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
}

describe('role checks over HTTP', () => {
  it('answers 401 without a session and 403 for a role the table does not allow', async () => {
    const url = await start();
    expect((await fetch(`${url}/editor.entrants`)).status).toBe(401);
    const marshal = await fetch(`${url}/editor.results`, {
      headers: { cookie: await accessCookie('marshal') },
    });
    expect(marshal.status).toBe(403);
  });

  it('serves the editor lists to the roles that may read them', async () => {
    const url = await start();
    const organizer = await fetch(`${url}/editor.entrants`, {
      headers: { cookie: await accessCookie('organizer') },
    });
    expect(organizer.status).toBe(200);
    const timing = { cookie: await accessCookie('timing-operator') };
    expect((await fetch(`${url}/editor.results`, { headers: timing })).status).toBe(200);
    expect((await fetch(`${url}/editor.entrants`, { headers: timing })).status).toBe(403);
  });

  it('keeps the public procedures open', async () => {
    const url = await start();
    expect((await fetch(`${url}/event.get`)).status).toBe(200);
  });
});

describe('origin rule over HTTP', () => {
  async function firstEntrant(url: string) {
    const listed = await fetch(`${url}/editor.entrants`, {
      headers: { cookie: await accessCookie('organizer') },
    });
    const body = (await listed.json()) as { result: { data: { name: string }[] } };
    return body.result.data[0]!;
  }

  it('lets a cookie mutation from the CMS origin through and stops one from another origin', async () => {
    const url = await start();
    const entrant = await firstEntrant(url);
    const cookie = await accessCookie('organizer');
    const renamed = JSON.stringify({ ...entrant, name: 'Test Renamed' });

    const foreign = await post(
      `${url}/editor.updateEntrant`,
      { cookie, origin: 'http://evil.test' },
      renamed,
    );
    expect(foreign.status).toBe(403);
    expect((await firstEntrant(url)).name).toBe(entrant.name);

    const noOrigin = await post(`${url}/editor.updateEntrant`, { cookie }, renamed);
    expect(noOrigin.status).toBe(403);

    const allowed = await post(
      `${url}/editor.updateEntrant`,
      { cookie, origin: cmsOrigin },
      renamed,
    );
    expect(allowed.status).toBe(200);
    expect((await firstEntrant(url)).name).toBe('Test Renamed');
  });
});

describe('rate limits over HTTP', () => {
  it('answers 429 with Retry-After once the auth limit is used up', async () => {
    const url = await start({ rateLimits: { auth: { limit: 2, windowMs: 60_000 } } });
    expect((await fetch(`${url}/auth/ok`)).status).toBe(503);
    expect((await fetch(`${url}/auth/ok`)).status).toBe(503);
    const limited = await fetch(`${url}/auth/ok`);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('limits mutations and leaves reads alone', async () => {
    const url = await start({ rateLimits: { mutation: { limit: 1, windowMs: 60_000 } } });
    const headers = { cookie: await accessCookie('organizer'), origin: cmsOrigin };
    expect((await post(`${url}/editor.updateEntrant`, headers)).status).toBe(400);
    expect((await post(`${url}/editor.updateEntrant`, headers)).status).toBe(429);
    for (let i = 0; i < 5; i += 1) expect((await fetch(`${url}/event.get`)).status).toBe(200);
  });

  it('counts by socket address and ignores the forwarded address unless the proxy is trusted', async () => {
    const options = { rateLimits: { auth: { limit: 1, windowMs: 60_000 } } };
    const untrusted = await start(options);
    await fetch(`${untrusted}/auth/ok`, { headers: { 'x-client-address': '198.51.100.1' } });
    const second = await fetch(`${untrusted}/auth/ok`, {
      headers: { 'x-client-address': '198.51.100.2' },
    });
    expect(second.status).toBe(429);

    const trusted = await start({ ...options, trustProxy: true });
    await fetch(`${trusted}/auth/ok`, { headers: { 'x-client-address': '198.51.100.1' } });
    const other = await fetch(`${trusted}/auth/ok`, {
      headers: { 'x-client-address': '198.51.100.2' },
    });
    expect(other.status).toBe(503);
    const same = await fetch(`${trusted}/auth/ok`, {
      headers: { 'x-client-address': '198.51.100.1' },
    });
    expect(same.status).toBe(429);
  });
});

describe('auth routes', () => {
  const fixtures: AuthFixture[] = [];
  async function fixture(options: Parameters<typeof startAuthFixture>[0] = {}) {
    const started = await startAuthFixture(options);
    fixtures.push(started);
    return started;
  }
  afterEach(async () => {
    await Promise.all(fixtures.splice(0).map((started) => started.close()));
  });

  const accessFrom = (response: Response) => response.headers.getSetCookie()[0] ?? '';

  it('reports the signed-in session and 401 without one', async () => {
    const url = await start();
    const signedIn = await fetch(`${url}/auth/session`, {
      headers: { cookie: await accessCookie('timing-operator') },
    });
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toEqual({ login: 'test-login', role: 'timing-operator' });
    expect((await fetch(`${url}/auth/session`)).status).toBe(401);
  });

  it('mints a ten-minute access cookie for a Better Auth session of an organizer', async () => {
    const { url, signIn } = await fixture();
    const session = await signIn('Test-Organizer');

    const response = await post(`${url}/auth/access`, { cookie: session, origin: siteOrigin });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ login: 'Test-Organizer', role: 'organizer' });
    const cookie = accessFrom(response);
    expect(cookie).toMatch(/^lagoon_access=[\w-]+\.[\w-]+\.[\w-]+; /);
    expect(cookie).toContain('Max-Age=600');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');

    const listed = await fetch(`${url}/editor.entrants`, {
      headers: { cookie: cookie.split(';')[0]! },
    });
    expect(listed.status).toBe(200);
  });

  it('refuses an access cookie without a session', async () => {
    const { url } = await fixture();
    const none = await post(`${url}/auth/access`, { origin: siteOrigin });
    expect(none.status).toBe(401);
    const forged = await post(`${url}/auth/access`, {
      cookie: 'lagoon.session_token=forged.value',
      origin: siteOrigin,
    });
    expect(forged.status).toBe(401);
  });

  it('refuses an access cookie once the login is off the organizer list', async () => {
    const { url, signIn, organizerLogins } = await fixture();
    const session = await signIn('Test-Organizer');
    organizerLogins.length = 0;

    const response = await post(`${url}/auth/access`, { cookie: session, origin: siteOrigin });
    expect(response.status).toBe(401);
    expect(accessFrom(response)).toContain('Max-Age=0');
  });

  it('stops a request for an access cookie from another origin', async () => {
    const { url, signIn } = await fixture();
    const response = await post(`${url}/auth/access`, {
      cookie: await signIn('Test-Organizer'),
      origin: 'http://evil.test',
    });
    expect(response.status).toBe(403);
  });

  it('signs out by revoking the session and clearing the access cookie', async () => {
    const { url, db, signIn } = await fixture();
    const session = await signIn('Test-Organizer');
    const out = await post(`${url}/auth/logout`, { cookie: session, origin: siteOrigin });
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie().some((c) => c.startsWith('lagoon_access=;'))).toBe(true);
    const left = db.$client.prepare('select count(*) as n from session').get() as { n: number };
    expect(left.n).toBe(0);
    const after = await post(`${url}/auth/access`, { cookie: session, origin: siteOrigin });
    expect(after.status).toBe(401);
  });

  it('marks the access cookie Secure only when the request is https', async () => {
    const { url, signIn } = await fixture({ api: { trustProxy: true } });
    const session = await signIn('Test-Organizer');
    const secure = await post(`${url}/auth/access`, {
      cookie: session,
      origin: siteOrigin,
      'x-forwarded-proto': 'https',
    });
    expect(accessFrom(secure)).toContain('; Secure');
    const plain = await post(`${url}/auth/access`, { cookie: session, origin: siteOrigin });
    expect(accessFrom(plain)).not.toContain('Secure');
  });

  it('does not count session reads against the auth limit', async () => {
    const url = await start({ rateLimits: { auth: { limit: 1, windowMs: 60_000 } } });
    for (let i = 0; i < 3; i += 1) expect((await fetch(`${url}/auth/session`)).status).toBe(401);
  });

  it('answers 503 on the sign-in and access routes when sign-in is not configured', async () => {
    const url = await start();
    expect((await fetch(`${url}/auth/ok`)).status).toBe(503);
    expect((await post(`${url}/auth/access`, {})).status).toBe(503);
  });

  it('answers 404 for an unknown route and 405 for the wrong method', async () => {
    const { url } = await fixture();
    expect((await fetch(`${url}/auth/unknown`)).status).toBe(404);
    const wrong = await fetch(`${url}/auth/access`);
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('allow')).toBe('POST');
  });

  it('answers 503 when no secret is configured', async () => {
    const url = await start({ jwtSecret: undefined });
    expect((await fetch(`${url}/auth/session`)).status).toBe(503);
  });

  it('has no hand-built sign-in or refresh routes any more', async () => {
    const { url } = await fixture();
    for (const path of ['login', 'callback', 'refresh']) {
      expect((await fetch(`${url}/auth/${path}`)).status).toBe(404);
    }
  });
});
