export const defaultApiUrl = 'http://127.0.0.1:4000';

const procedurePath = /^[A-Za-z0-9_,-]+(?:\.[A-Za-z0-9_,-]+)*$/;
const forwardedHeaders = ['content-type', 'authorization', 'cookie', 'origin', 'x-forwarded-proto'];
const authPaths = [
  'session',
  'access',
  'logout',
  'sign-in/social',
  'callback/provider',
  'get-session',
  'sign-out',
  'error',
];
const bodylessStatuses = [204, 205, 304];
const clientAddressHeader = 'x-client-address';

export async function forwardToApi(
  request: Request,
  segments: readonly string[],
  apiUrl: string,
  send: typeof fetch = fetch,
): Promise<Response> {
  const [procedures, ...extra] = segments;
  if (procedures === undefined || extra.length > 0 || !procedurePath.test(procedures)) {
    return new Response('Unknown API path', { status: 400 });
  }
  return forward(request, `/${procedures}`, apiUrl, send);
}

export async function forwardAuthToApi(
  request: Request,
  segments: readonly string[],
  apiUrl: string,
  send: typeof fetch = fetch,
): Promise<Response> {
  const path = segments.join('/');
  if (!authPaths.includes(path)) return new Response('Unknown API path', { status: 400 });
  return forward(request, `/auth/${path}`, apiUrl, send);
}

async function forward(
  request: Request,
  pathname: string,
  apiUrl: string,
  send: typeof fetch,
): Promise<Response> {
  const target = new URL(pathname, new URL(apiUrl).origin);
  target.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of forwardedHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const clientAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (clientAddress) headers.set(clientAddressHeader, clientAddress);
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';

  const body = hasBody ? await request.text() : undefined;
  let answer: Response;
  try {
    answer = await send(target.toString(), {
      method: request.method,
      headers,
      redirect: 'manual',
      ...(body === undefined ? {} : { body }),
    });
  } catch {
    return new Response('The API could not be reached', { status: 502 });
  }
  const answerHeaders = new Headers({
    'content-type': answer.headers.get('content-type') ?? 'application/json',
  });
  const location = answer.headers.get('location');
  if (location !== null) answerHeaders.set('location', location);
  for (const cookie of answer.headers.getSetCookie()) answerHeaders.append('set-cookie', cookie);
  const text = await answer.text();
  return new Response(bodylessStatuses.includes(answer.status) ? null : text, {
    status: answer.status,
    headers: answerHeaders,
  });
}
