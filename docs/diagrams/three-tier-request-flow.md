# A page request reaches the shared router through a server-side tRPC call

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js server (apps/web or apps/cms)
    participant A as apps/api (HTTP server)
    participant R as appRouter (packages/router)
    participant S as In-memory store (apps/api)

    B->>N: GET /
    N->>A: HTTP GET /schedule.list?input=... (typed client)
    A->>A: createContext returns { store }
    A->>R: dispatch to schedule.list
    R->>R: validate input (Zod)
    R->>S: ctx.store.listSessions()
    S-->>R: sessions
    R->>R: validate output (Zod)
    R-->>A: result
    A-->>N: JSON { result: { data } }
    N-->>B: rendered HTML
```

The browser only talks to a Next.js app. The Next.js server calls `apps/api` with a client typed by `AppRouter`, so the API is never reached from the browser and needs no CORS configuration. The router package holds procedures and validation but no data; the store lives in `apps/api` and enters each request through the context.

Source files:

- [`apps/web/src/lib/trpc.ts`](../../apps/web/src/lib/trpc.ts) and [`apps/cms/src/lib/trpc.ts`](../../apps/cms/src/lib/trpc.ts): the typed clients
- [`apps/api/src/server.ts`](../../apps/api/src/server.ts) and [`apps/api/src/store.ts`](../../apps/api/src/store.ts): the HTTP server and the store
- [`packages/router/src/router.ts`](../../packages/router/src/router.ts): the router and its exported types
- [`packages/router/src/routers/schedule.ts`](../../packages/router/src/routers/schedule.ts), [`packages/router/src/routers/results.ts`](../../packages/router/src/routers/results.ts): the procedures
