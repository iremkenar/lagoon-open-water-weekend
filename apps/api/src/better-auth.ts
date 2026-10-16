import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { genericOAuth } from 'better-auth/plugins/generic-oauth';
import type { OAuthSettings } from './config';
import type { AppDatabase } from './db/open';
import * as authSchema from './db/auth-schema';

export const providerId = 'provider';
const providerTimeoutMs = 5000;
const loginPattern = /^[A-Za-z0-9._-]{1,100}$/;

export interface AuthOptions {
  db: AppDatabase;
  secret: string;
  baseURL: string;
  trustedOrigins: readonly string[];
  oauth: OAuthSettings;
}

async function fetchLogin(userUrl: string, accessToken: string): Promise<string | null> {
  const response = await fetch(userUrl, {
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: 'application/json',
      'user-agent': 'lagoon-api',
    },
    signal: AbortSignal.timeout(providerTimeoutMs),
  });
  if (!response.ok) return null;
  const { login } = (await response.json()) as { login?: unknown };
  return typeof login === 'string' && loginPattern.test(login) ? login : null;
}

export function createAuth(options: AuthOptions) {
  const { db, oauth } = options;
  return betterAuth({
    secret: options.secret,
    baseURL: options.baseURL,
    basePath: '/auth',
    trustedOrigins: [...options.trustedOrigins],
    database: drizzleAdapter(db, { provider: 'sqlite', schema: authSchema }),
    advanced: { cookiePrefix: 'lagoon' },
    plugins: [
      genericOAuth({
        config: [
          {
            providerId,
            clientId: oauth.clientId,
            clientSecret: oauth.clientSecret,
            authorizationUrl: oauth.authorizeUrl,
            tokenUrl: oauth.tokenUrl,
            redirectURI: oauth.redirectUri,
            pkce: true,
            getUserInfo: async (tokens) => {
              if (tokens.accessToken === undefined) return null;
              const login = await fetchLogin(oauth.userUrl, tokens.accessToken);
              if (login === null) return null;
              return {
                id: login.toLowerCase(),
                name: login,
                email: `${login.toLowerCase()}@users.invalid`,
                emailVerified: false,
              };
            },
          },
        ],
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
