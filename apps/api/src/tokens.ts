import { roles, type AuthSession, type Role } from '@lagoon/shared';
import { jwtVerify, SignJWT, type JWTPayload } from 'jose';

export const accessLifetimeSeconds = 10 * 60;

const issuer = 'lagoon-api';
const algorithm = 'HS256';
const accessUse = 'access';

export interface TokenService {
  issueAccess(session: AuthSession): Promise<string>;
  verifyAccess(token: string): Promise<AuthSession | null>;
}

function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

export function createTokenService(options: { secret: string; now: () => Date }): TokenService {
  const key = new TextEncoder().encode(options.secret);

  return {
    async issueAccess(session) {
      const issuedAt = Math.floor(options.now().getTime() / 1000);
      return new SignJWT({ role: session.role, use: accessUse })
        .setProtectedHeader({ alg: algorithm })
        .setSubject(session.login)
        .setIssuer(issuer)
        .setIssuedAt(issuedAt)
        .setExpirationTime(issuedAt + accessLifetimeSeconds)
        .sign(key);
    },
    async verifyAccess(token) {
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
      const { sub, role } = payload;
      if (payload['use'] !== accessUse || typeof sub !== 'string' || !isRole(role)) return null;
      return { login: sub, role };
    },
  };
}
