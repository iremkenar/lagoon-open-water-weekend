import { timingSafeEqual } from 'node:crypto';
import type { AuthSession } from '@lagoon/router';
import { accessCookie, readCookie } from './cookies';
import type { TokenService } from './tokens';

interface SessionRequest {
  headers: { authorization?: string | undefined; cookie?: string | undefined };
}

interface SessionSources {
  tokens?: TokenService | undefined;
  operatorToken?: string | undefined;
}

export const operatorTokenLogin = 'operator-token';

function sameToken(expected: string, presented: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(presented);
  return a.length === b.length && timingSafeEqual(a, b);
}

function bearerToken(header: string): string | null {
  return /^Bearer (\S+)$/.exec(header)?.[1] ?? null;
}

export async function resolveSession(
  request: SessionRequest,
  { tokens, operatorToken }: SessionSources,
): Promise<AuthSession | null> {
  const { authorization, cookie } = request.headers;
  if (authorization !== undefined) {
    const presented = bearerToken(authorization);
    if (operatorToken === undefined || presented === null || !sameToken(operatorToken, presented)) {
      return null;
    }
    return { login: operatorTokenLogin, role: 'organizer' };
  }
  const access = readCookie(cookie, accessCookie);
  if (tokens === undefined || access === null) return null;
  return tokens.verifyAccess(access);
}
