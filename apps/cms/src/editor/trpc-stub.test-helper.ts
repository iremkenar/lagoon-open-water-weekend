import { vi } from 'vitest';

export interface StubSession {
  login: string;
  role: string;
}

export interface StubOptions {
  session: StubSession | null;
  data: Record<string, unknown>;
  forbidden?: boolean;
}

export function stubCms(options: StubOptions) {
  const live = { session: options.session };
  const stub = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input), 'http://cms.test');
    if (url.pathname === '/auth/session') {
      return live.session === null
        ? new Response('{"error":"Not signed in"}', { status: 401 })
        : Response.json(live.session);
    }
    if (url.pathname === '/auth/logout') {
      live.session = null;
      return new Response(null, { status: 204 });
    }
    const names = decodeURIComponent(url.pathname.replace(/^\/trpc\//, '')).split(',');
    const refusal =
      live.session === null
        ? { code: 'UNAUTHORIZED', httpStatus: 401, message: 'Sign-in required' }
        : options.forbidden
          ? { code: 'FORBIDDEN', httpStatus: 403, message: 'This role may not call this procedure' }
          : null;
    const body = names.map((path) =>
      refusal === null
        ? { result: { data: options.data[path] } }
        : {
            error: {
              message: refusal.message,
              code: -32001,
              data: { code: refusal.code, httpStatus: refusal.httpStatus, path },
            },
          },
    );
    void init;
    return new Response(JSON.stringify(body), {
      status: refusal?.httpStatus ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', stub);
  return { stub, live };
}
