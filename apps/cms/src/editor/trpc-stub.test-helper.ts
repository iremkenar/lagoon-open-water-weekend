import { vi } from 'vitest';

export function stubTrpc(options: { token: string; data: Record<string, unknown> }) {
  const stub = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input), 'http://cms.test');
    const names = decodeURIComponent(url.pathname.replace(/^\/trpc\//, '')).split(',');
    const authorized =
      new Headers(init?.headers).get('authorization') === `Bearer ${options.token}`;
    const body = names.map((path) =>
      authorized
        ? { result: { data: options.data[path] } }
        : {
            error: {
              message: 'Operator token required',
              code: -32001,
              data: { code: 'UNAUTHORIZED', httpStatus: 401, path },
            },
          },
    );
    return new Response(JSON.stringify(body), {
      status: authorized ? 200 : 401,
      headers: { 'content-type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', stub);
  return stub;
}
