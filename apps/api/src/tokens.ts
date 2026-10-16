import { randomUUID } from 'node:crypto';
import { roles, type AuthSession, type Role } from '@lagoon/shared';
import { jwtVerify, SignJWT, type JWTPayload } from 'jose';

export const accessLifetimeSeconds = 10 * 60;
export const refreshLifetimeSeconds = 7 * 24 * 60 * 60;

const issuer = 'lagoon-api';
const algorithm = 'HS256';

type TokenUse = 'access' | 'refresh';

export interface RotatedSession {
  session: AuthSession;
  access: string;
  refresh: string;
}

export interface TokenService {
  issueAccess(session: AuthSession): Promise<string>;
  issueRefresh(session: AuthSession): Promise<string>;
  verifyAccess(token: string): Promise<AuthSession | null>;
  rotate(refreshToken: string): Promise<RotatedSession | null>;
  revoke(refreshToken: string): Promise<void>;
}

interface Verified {
  session: AuthSession;
  jti: string | undefined;
  expiresAt: number;
}

function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

export function createTokenService(options: { secret: string; now: () => Date }): TokenService {
  const key = new TextEncoder().encode(options.secret);
  const usedRefresh = new Map<string, number>();

  const seconds = () => Math.floor(options.now().getTime() / 1000);

  async function sign(session: AuthSession, use: TokenUse, lifetime: number): Promise<string> {
    const issuedAt = seconds();
    const jwt = new SignJWT({ role: session.role, use })
      .setProtectedHeader({ alg: algorithm })
      .setSubject(session.login)
      .setIssuer(issuer)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + lifetime);
    if (use === 'refresh') jwt.setJti(randomUUID());
    return jwt.sign(key);
  }

  async function verify(token: string, use: TokenUse): Promise<Verified | null> {
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, key, {
        algorithms: [algorithm],
        issuer,
        currentDate: options.now(),
      }));
    } catch {
      return null;
    }
    const { sub, role, exp } = payload;
    if (payload['use'] !== use || typeof sub !== 'string' || !isRole(role) || exp === undefined) {
      return null;
    }
    return { session: { login: sub, role }, jti: payload.jti, expiresAt: exp };
  }

  function forgetExpired(): void {
    const current = seconds();
    for (const [jti, expiresAt] of usedRefresh) {
      if (expiresAt <= current) usedRefresh.delete(jti);
    }
  }

  async function consume(refreshToken: string): Promise<AuthSession | null> {
    const verified = await verify(refreshToken, 'refresh');
    if (verified === null || verified.jti === undefined) return null;
    forgetExpired();
    if (usedRefresh.has(verified.jti)) return null;
    usedRefresh.set(verified.jti, verified.expiresAt);
    return verified.session;
  }

  return {
    issueAccess: (session) => sign(session, 'access', accessLifetimeSeconds),
    issueRefresh: (session) => sign(session, 'refresh', refreshLifetimeSeconds),
    verifyAccess: async (token) => (await verify(token, 'access'))?.session ?? null,
    async rotate(refreshToken) {
      const session = await consume(refreshToken);
      if (session === null) return null;
      return {
        session,
        access: await sign(session, 'access', accessLifetimeSeconds),
        refresh: await sign(session, 'refresh', refreshLifetimeSeconds),
      };
    },
    async revoke(refreshToken) {
      await consume(refreshToken);
    },
  };
}
