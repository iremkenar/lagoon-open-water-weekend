import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultHost } from './config';
import { createApiServer, type ApiServerOptions } from './server';
import { createStore } from './store';
import { createTokenService } from './tokens';

const secret = 'fake-test-secret-fake-test-secret';
const operatorToken = 'fake-operator-token';
const cmsOrigin = 'http://localhost:3001';
const tokens = createTokenService({ secret, now: () => new Date() });

const open: { close: () => Promise<void> }[] = [];

async function start(options: ApiServerOptions = {}): Promise<string> {
  const server = createApiServer(createStore(), {
    jwtSecret: secret,
    allowedOrigins: [cmsOrigin],
    operatorToken,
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

async function refreshCookie() {
  return `lagoon_refresh=${await tokens.issueRefresh({ login: 'test-login', role: 'organizer' })}`;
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

  it('accepts the operator token as a bearer header and as the organizer role', async () => {
    const url = await start();
    const response = await fetch(`${url}/editor.entrants`, {
      headers: { authorization: `Bearer ${operatorToken}` },
    });
    expect(response.status).toBe(200);
  });

  it('does not accept the operator token in a cookie', async () => {
    const url = await start();
    const response = await fetch(`${url}/editor.entrants`, {
      headers: { cookie: `lagoon_access=${operatorToken}` },
    });
    expect(response.status).toBe(401);
  });

  it('refuses the operator token when none is configured', async () => {
    const url = await start({ operatorToken: undefined });
    const response = await fetch(`${url}/editor.entrants`, {
      headers: { authorization: `Bearer ${operatorToken}` },
    });
    expect(response.status).toBe(401);
  });
});

describe('origin rule over HTTP', () => {
  async function firstEntrant(url: string) {
    const listed = await fetch(`${url}/editor.entrants`, {
      headers: { authorization: `Bearer ${operatorToken}` },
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

  it('does not apply to a bearer request, which carries no ambient credential', async () => {
    const url = await start();
    const entrant = await firstEntrant(url);
    const response = await post(
      `${url}/editor.updateEntrant`,
      { authorization: `Bearer ${operatorToken}`, origin: 'http://evil.test' },
      JSON.stringify(entrant),
    );
    expect(response.status).toBe(200);
  });
});

describe('rate limits over HTTP', () => {
  it('answers 429 with Retry-After once the auth limit is used up', async () => {
    const url = await start({ rateLimits: { auth: { limit: 2, windowMs: 60_000 } } });
    expect((await fetch(`${url}/auth/login`)).status).toBe(503);
    expect((await fetch(`${url}/auth/login`)).status).toBe(503);
    const limited = await fetch(`${url}/auth/login`);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('limits mutations and leaves reads alone', async () => {
    const url = await start({ rateLimits: { mutation: { limit: 1, windowMs: 60_000 } } });
    const headers = { authorization: `Bearer ${operatorToken}` };
    expect((await post(`${url}/editor.updateEntrant`, headers)).status).toBe(400);
    expect((await post(`${url}/editor.updateEntrant`, headers)).status).toBe(429);
    for (let i = 0; i < 5; i += 1) expect((await fetch(`${url}/event.get`)).status).toBe(200);
  });

  it('counts by socket address and ignores the forwarded address unless the proxy is trusted', async () => {
    const options = { rateLimits: { auth: { limit: 1, windowMs: 60_000 } } };
    const untrusted = await start(options);
    await fetch(`${untrusted}/auth/login`, { headers: { 'x-client-address': '198.51.100.1' } });
    const second = await fetch(`${untrusted}/auth/login`, {
      headers: { 'x-client-address': '198.51.100.2' },
    });
    expect(second.status).toBe(429);

    const trusted = await start({ ...options, trustProxy: true });
    await fetch(`${trusted}/auth/login`, { headers: { 'x-client-address': '198.51.100.1' } });
    const other = await fetch(`${trusted}/auth/login`, {
      headers: { 'x-client-address': '198.51.100.2' },
    });
    expect(other.status).toBe(503);
    const same = await fetch(`${trusted}/auth/login`, {
      headers: { 'x-client-address': '198.51.100.1' },
    });
    expect(same.status).toBe(429);
  });
});

describe('auth routes', () => {
  it('reports the signed-in session and 401 without one', async () => {
    const url = await start();
    const signedIn = await fetch(`${url}/auth/session`, {
      headers: { cookie: await accessCookie('timing-operator') },
    });
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toEqual({ login: 'test-login', role: 'timing-operator' });
    expect((await fetch(`${url}/auth/session`)).status).toBe(401);
  });

  it('rotates the refresh token into new cookies and refuses the old one afterwards', async () => {
    const url = await start();
    const cookie = await refreshCookie();
    const headers = { cookie, origin: cmsOrigin };

    const first = await post(`${url}/auth/refresh`, headers);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ login: 'test-login', role: 'organizer' });
    const setCookies = first.headers.getSetCookie();
    expect(setCookies).toHaveLength(2);
    expect(setCookies[0]).toMatch(/^lagoon_access=[\w-]+\.[\w-]+\.[\w-]+; .*HttpOnly/);
    expect(setCookies[1]).toMatch(/^lagoon_refresh=.*Path=\/auth/);

    const replay = await post(`${url}/auth/refresh`, headers);
    expect(replay.status).toBe(401);
    expect(replay.headers.getSetCookie().every((c) => c.includes('Max-Age=0'))).toBe(true);
  });

  it('ends the session of an organizer who is no longer on the allowlist', async () => {
    const url = await start({
      oauth: {
        authorizeUrl: 'http://provider.test/authorize',
        tokenUrl: 'http://provider.test/token',
        userUrl: 'http://provider.test/user',
        clientId: 'fake-client-id',
        clientSecret: 'fake-client-secret',
        redirectUri: 'http://cms.test/auth/callback',
        organizerLogins: ['someone-else'],
      },
    });
    const response = await post(`${url}/auth/refresh`, {
      cookie: await refreshCookie(),
      origin: cmsOrigin,
    });
    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie().every((c) => c.includes('Max-Age=0'))).toBe(true);
  });

  it('stops a refresh from another origin', async () => {
    const url = await start();
    const response = await post(`${url}/auth/refresh`, {
      cookie: await refreshCookie(),
      origin: 'http://evil.test',
    });
    expect(response.status).toBe(403);
  });

  it('logs out by clearing the cookies and revoking the refresh token', async () => {
    const url = await start();
    const cookie = await refreshCookie();
    const out = await post(`${url}/auth/logout`, { cookie, origin: cmsOrigin });
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie().every((c) => c.includes('Max-Age=0'))).toBe(true);
    const after = await post(`${url}/auth/refresh`, { cookie, origin: cmsOrigin });
    expect(after.status).toBe(401);
  });

  it('marks cookies Secure only when the request is https', async () => {
    const url = await start({ trustProxy: true });
    const headers = { cookie: await refreshCookie(), origin: cmsOrigin };
    const secure = await post(`${url}/auth/refresh`, { ...headers, 'x-forwarded-proto': 'https' });
    expect(secure.headers.getSetCookie().every((c) => c.includes('; Secure'))).toBe(true);
    const plain = await post(`${url}/auth/refresh`, {
      cookie: await refreshCookie(),
      origin: cmsOrigin,
    });
    expect(plain.headers.getSetCookie().some((c) => c.includes('Secure'))).toBe(false);
  });

  it('does not count session reads against the auth limit', async () => {
    const url = await start({ rateLimits: { auth: { limit: 1, windowMs: 60_000 } } });
    for (let i = 0; i < 3; i += 1) expect((await fetch(`${url}/auth/session`)).status).toBe(401);
  });

  it('answers 503 on the sign-in steps when no provider is configured', async () => {
    const url = await start();
    expect((await fetch(`${url}/auth/login`)).status).toBe(503);
    expect((await fetch(`${url}/auth/callback`)).status).toBe(503);
  });

  it('answers 404 for an unknown route and 405 for the wrong method', async () => {
    const url = await start();
    expect((await fetch(`${url}/auth/unknown`)).status).toBe(404);
    const wrong = await fetch(`${url}/auth/refresh`);
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('allow')).toBe('POST');
  });

  it('answers 503 when no secret is configured', async () => {
    const url = await start({ jwtSecret: undefined });
    expect((await fetch(`${url}/auth/session`)).status).toBe(503);
  });
});
