import type { AuthSession } from '@lagoon/shared';
import { accessCookie, readCookie } from './cookies';
import type { TokenService } from './tokens';

interface SessionRequest {
  headers: { cookie?: string | undefined };
}

interface SessionSources {
  tokens?: TokenService | undefined;
}

export async function resolveSession(
  request: SessionRequest,
  { tokens }: SessionSources,
): Promise<AuthSession | null> {
  const { cookie } = request.headers;
  const access = readCookie(cookie, accessCookie);
  if (tokens === undefined || access === null) return null;
  return tokens.verifyAccess(access);
}
