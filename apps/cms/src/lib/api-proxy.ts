export const defaultApiUrl = 'http://127.0.0.1:4000';

const procedurePath = /^[A-Za-z0-9_,-]+(?:\.[A-Za-z0-9_,-]+)*$/;
const forwardedHeaders = ['content-type', 'authorization'];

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

  const target = new URL(`/${procedures}`, new URL(apiUrl).origin);
  target.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of forwardedHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';

  const body = hasBody ? await request.text() : undefined;
  let answer: Response;
  try {
    answer = await send(target.toString(), {
      method: request.method,
      headers,
      ...(body === undefined ? {} : { body }),
    });
  } catch {
    return new Response('The API could not be reached', { status: 502 });
  }
  return new Response(await answer.text(), {
    status: answer.status,
    headers: { 'content-type': answer.headers.get('content-type') ?? 'application/json' },
  });
}
