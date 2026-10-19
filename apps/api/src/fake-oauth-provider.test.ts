import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFakeOAuthHandler,
  createFakeOAuthProvider,
  demoProviderPath,
} from './fake-oauth-provider';

const clientId = 'fake-client-id';
const clientSecret = 'fake-client-secret';
const redirectUri = 'http://cms.test/auth/callback/provider';
const verifier = 'v'.repeat(43);
const challenge = createHash('sha256').update(verifier).digest('base64url');

const provider = createFakeOAuthProvider({
  clientId,
  clientSecret,
  logins: ['test-organizer', 'test-visitor'],
});
let base = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => provider.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(provider.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => provider.close(() => resolve()));
});

function authorizeQuery(overrides: Record<string, string> = {}) {
  return new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state: 'test-state',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    ...overrides,
  });
}

async function grant(login: string): Promise<string> {
  const query = authorizeQuery();
  query.set('login', login);
  const response = await fetch(`${base}/grant?${query}`, { redirect: 'manual' });
  const location = new URL(response.headers.get('location') ?? '');
  expect(location.origin + location.pathname).toBe(redirectUri);
  expect(location.searchParams.get('state')).toBe('test-state');
  return location.searchParams.get('code') ?? '';
}

function exchange(code: string, overrides: Record<string, string> = {}) {
  return fetch(`${base}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      ...overrides,
    }),
  });
}

describe('fake OAuth provider', () => {
  it('lists the two test logins on the authorize page', async () => {
    const page = await (await fetch(`${base}/authorize?${authorizeQuery()}`)).text();
    expect(page).toContain('test-organizer');
    expect(page).toContain('test-visitor');
  });

  it('refuses an authorize request for another client or without S256', async () => {
    const other = await fetch(`${base}/authorize?${authorizeQuery({ client_id: 'x' })}`);
    expect(other.status).toBe(400);
    const plain = await fetch(
      `${base}/authorize?${authorizeQuery({ code_challenge_method: 'plain' })}`,
    );
    expect(plain.status).toBe(400);
  });

  it('exchanges a code for a token that identifies the chosen login', async () => {
    const answer = (await (await exchange(await grant('test-organizer'))).json()) as {
      access_token: string;
    };
    const user = await fetch(`${base}/user`, {
      headers: { authorization: `Bearer ${answer.access_token}` },
    });
    expect(await user.json()).toEqual({ login: 'test-organizer' });
  });

  it('refuses a wrong verifier, a wrong secret and a second use of a code', async () => {
    expect(
      (await exchange(await grant('test-organizer'), { code_verifier: 'w'.repeat(43) })).status,
    ).toBe(400);
    expect((await exchange(await grant('test-organizer'), { client_secret: 'x' })).status).toBe(
      401,
    );
    const code = await grant('test-organizer');
    expect((await exchange(code)).status).toBe(200);
    expect((await exchange(code)).status).toBe(400);
  });

  it('answers 400 for a redirect address that is not a URL', async () => {
    const query = authorizeQuery({ redirect_uri: 'not a url' });
    query.set('login', 'test-organizer');
    expect((await fetch(`${base}/grant?${query}`, { redirect: 'manual' })).status).toBe(400);
  });

  it('refuses a login that is not offered and an unknown token', async () => {
    const query = authorizeQuery();
    query.set('login', 'someone-else');
    expect((await fetch(`${base}/grant?${query}`, { redirect: 'manual' })).status).toBe(400);
    const user = await fetch(`${base}/user`, { headers: { authorization: 'Bearer nope' } });
    expect(user.status).toBe(401);
  });
});

describe('fake OAuth provider handler under a path prefix', () => {
  const prefixed = createServer(
    createFakeOAuthHandler({
      clientId,
      clientSecret,
      logins: ['test-organizer', 'test-visitor'],
      basePath: demoProviderPath,
    }),
  );
  let prefixedBase = '';

  beforeAll(async () => {
    await new Promise<void>((resolve) => prefixed.listen(0, '127.0.0.1', resolve));
    prefixedBase = `http://127.0.0.1:${(prefixed.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => prefixed.close(() => resolve()));
  });

  it('uses a prefix that cannot be mistaken for a procedure or an auth path', () => {
    expect(demoProviderPath).toBe('/demo-oauth');
  });

  it('serves the authorize page under the prefix with grant links under the prefix', async () => {
    const response = await fetch(
      `${prefixedBase}${demoProviderPath}/authorize?${authorizeQuery()}`,
    );
    expect(response.status).toBe(200);
    const page = await response.text();
    expect(page).toContain(`href="${demoProviderPath}/grant?`);
    expect(page).not.toContain('href="/grant?');
  });

  it('answers 404 outside the prefix and for the bare prefix', async () => {
    expect((await fetch(`${prefixedBase}/authorize?${authorizeQuery()}`)).status).toBe(404);
    expect((await fetch(`${prefixedBase}${demoProviderPath}`)).status).toBe(404);
    expect((await fetch(`${prefixedBase}${demoProviderPath}x/authorize`)).status).toBe(404);
  });

  it('completes the grant, token and user steps under the prefix', async () => {
    const query = authorizeQuery();
    query.set('login', 'test-organizer');
    const granted = await fetch(`${prefixedBase}${demoProviderPath}/grant?${query}`, {
      redirect: 'manual',
    });
    const code = new URL(granted.headers.get('location') ?? '').searchParams.get('code') ?? '';
    const tokenResponse = await fetch(`${prefixedBase}${demoProviderPath}/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
      }),
    });
    const { access_token: accessToken } = (await tokenResponse.json()) as { access_token: string };
    const user = await fetch(`${prefixedBase}${demoProviderPath}/user`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(await user.json()).toEqual({ login: 'test-organizer' });
  });
});
