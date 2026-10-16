import type { AuthSession } from '@lagoon/shared';
import { accessCookie, readCookie } from './cookies';
import type { TokenService } from './tokens';

interface SessionRequest {
  headers: { authorization?: string | undefined; cookie?: string | undefined };
}

interface SessionSources {
  tokens?: TokenService | undefined;
}

export async function resolveSession(
  request: SessionRequest,
  { tokens }: SessionSources,
): Promise<AuthSession | null> {
  const { authorization, cookie } = request.headers;
  if (authorization !== undefined) return null;
  const access = readCookie(cookie, accessCookie);
  if (tokens === undefined || access === null) return null;
  return tokens.verifyAccess(access);
}
