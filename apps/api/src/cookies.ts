import { accessLifetimeSeconds } from './tokens';

export const accessCookie = 'lagoon_access';
export const sessionCookie = 'lagoon.session_token';
export const secureSessionCookie = `__Secure-${sessionCookie}`;

function serialize(value: string, maxAge: number, secure: boolean): string {
  const parts = [
    `${accessCookie}=${value}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function accessCookieHeader(access: string, secure: boolean): string {
  return serialize(access, accessLifetimeSeconds, secure);
}

export function clearedAccessCookie(secure: boolean): string {
  return serialize('', 0, secure);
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

export function carriesSessionCookie(header: string | undefined): boolean {
  return [accessCookie, sessionCookie, secureSessionCookie].some(
    (name) => readCookie(header, name) !== null,
  );
}

interface SecureCheckRequest {
  headers: Record<string, string | string[] | undefined>;
  socket: object;
}

export function isSecureRequest(request: SecureCheckRequest, trustProxy: boolean): boolean {
  if ('encrypted' in request.socket && request.socket.encrypted === true) return true;
  return trustProxy && request.headers['x-forwarded-proto'] === 'https';
}
