import { carriesSessionCookie } from './cookies';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function isSafeMethod(method: string | undefined): boolean {
  return safeMethods.has(method ?? 'GET');
}

interface CsrfRequest {
  method?: string | undefined;
  headers: {
    cookie?: string | undefined;
    origin?: string | undefined;
  };
}

export function violatesCsrfRule(request: CsrfRequest, allowedOrigins: readonly string[]): boolean {
  if (isSafeMethod(request.method)) return false;
  const { cookie } = request.headers;
  if (!carriesSessionCookie(cookie)) return false;
  const { origin } = request.headers;
  return origin === undefined || !allowedOrigins.includes(origin);
}
