import { accessLifetimeSeconds, refreshLifetimeSeconds } from './tokens';

export const accessCookie = 'lagoon_access';
export const refreshCookie = 'lagoon_refresh';
export const oauthCookie = 'lagoon_oauth';
export const refreshCookiePath = '/auth';
const oauthLifetimeSeconds = 600;

interface CookieSpec {
  name: string;
  value: string;
  path: string;
  maxAge: number;
  secure: boolean;
}

function serialize({ name, value, path, maxAge, secure }: CookieSpec): string {
  const parts = [
    `${name}=${value}`,
    `Path=${path}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function sessionCookies(options: {
  access: string;
  refresh: string;
  secure: boolean;
}): string[] {
  const { access, refresh, secure } = options;
  return [
    serialize({
      name: accessCookie,
      value: access,
      path: '/',
      maxAge: accessLifetimeSeconds,
      secure,
    }),
    serialize({
      name: refreshCookie,
      value: refresh,
      path: refreshCookiePath,
      maxAge: refreshLifetimeSeconds,
      secure,
    }),
  ];
}

export function clearedSessionCookies(secure: boolean): string[] {
  return [
    serialize({ name: accessCookie, value: '', path: '/', maxAge: 0, secure }),
    serialize({ name: refreshCookie, value: '', path: refreshCookiePath, maxAge: 0, secure }),
  ];
}

export function readCookie(header: string | undefined, name: string): string | null {
  if (header === undefined) return null;
  const found: string[] = [];
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0 && part.slice(0, separator).trim() === name) {
      found.push(part.slice(separator + 1).trim());
    }
  }
  return found.length === 1 ? (found[0] ?? null) : null;
}

interface SecureCheckRequest {
  headers: Record<string, string | string[] | undefined>;
  socket: object;
}

export function isSecureRequest(request: SecureCheckRequest, trustProxy: boolean): boolean {
  if ('encrypted' in request.socket && request.socket.encrypted === true) return true;
  return trustProxy && request.headers['x-forwarded-proto'] === 'https';
}

export function oauthStateCookie(value: string, secure: boolean): string {
  return serialize({
    name: oauthCookie,
    value,
    path: refreshCookiePath,
    maxAge: oauthLifetimeSeconds,
    secure,
  });
}

export function clearedOauthCookie(secure: boolean): string {
  return serialize({ name: oauthCookie, value: '', path: refreshCookiePath, maxAge: 0, secure });
}
