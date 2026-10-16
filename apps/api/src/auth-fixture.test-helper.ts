import type { AddressInfo } from 'node:net';
import { createAuth } from './better-auth';
import { defaultHost } from './config';
import type { AppDatabase } from './db/open';
import { createTestDatabase } from './db/test-database.test-helper';
import { createFakeOAuthProvider } from './fake-oauth-provider';
import { createApiServer, type ApiServerOptions } from './server';
import { createStore } from './store';

export const siteOrigin = 'http://localhost:3001';
export const fakeJwtSecret = 'fake-test-secret-fake-test-secret';
export const fakeAuthSecret = 'fake-auth-secret-fake-auth-secret-00';

export interface AuthFixture {
  url: string;
  db: AppDatabase;
  organizerLogins: string[];
  signIn(login: string): Promise<string>;
  close(): Promise<void>;
}

function setCookies(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

export async function startAuthFixture(
  options: { organizerLogins?: string[]; api?: Partial<ApiServerOptions> } = {},
): Promise<AuthFixture> {
  const organizerLogins = options.organizerLogins ?? ['test-organizer'];
  const provider = createFakeOAuthProvider({
    clientId: 'fake-client-id',
    clientSecret: 'fake-client-secret',
    logins: ['Test-Organizer', 'test-visitor'],
  });
  await new Promise<void>((resolve) => provider.listen(0, defaultHost, resolve));
  const providerUrl = `http://${defaultHost}:${(provider.address() as AddressInfo).port}`;
  const db = createTestDatabase();
  const auth = createAuth({
    db,
    secret: fakeAuthSecret,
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
  const server = createApiServer(createStore(db), {
    jwtSecret: fakeJwtSecret,
    allowedOrigins: [siteOrigin],
    auth,
    organizerLogins,
    ...options.api,
  });
  await new Promise<void>((resolve) => server.listen(0, defaultHost, resolve));
  const url = `http://${defaultHost}:${(server.address() as AddressInfo).port}`;

  return {
    url,
    db,
    organizerLogins,
    async signIn(login) {
      const start = await fetch(`${url}/auth/sign-in/social`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: siteOrigin },
        body: JSON.stringify({
          provider: 'provider',
          callbackURL: '/editor',
          errorCallbackURL: '/editor',
        }),
      });
      const { url: authorizeUrl } = (await start.json()) as { url: string };
      const grant = await fetch(`${authorizeUrl.replace('/authorize', '/grant')}&login=${login}`, {
        redirect: 'manual',
      });
      const callback = new URL(grant.headers.get('location') ?? '');
      const finished = await fetch(`${url}${callback.pathname}${callback.search}`, {
        headers: { cookie: setCookies(start) },
        redirect: 'manual',
      });
      return setCookies(finished);
    },
    async close() {
      await new Promise<void>((resolve) => provider.close(() => resolve()));
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
