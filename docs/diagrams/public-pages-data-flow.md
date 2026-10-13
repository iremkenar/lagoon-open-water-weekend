# A public page sends its shell first, streams its data, and shows an error page only where the data failed

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js server (apps/web)
    participant A as API (apps/api)

    B->>W: GET /en/courses/3km
    W->>W: proxy keeps the locale, layout reads the theme cookie
    W->>A: courses.byId and event.get (typed client, once per request)
    alt unknown course
        A-->>W: NOT_FOUND
        W-->>B: 404, localized page-not-found (nothing sent before)
    else API down or other error
        A--xW: connection refused or server error
        W-->>B: 500, route error page with retry
    else course found
        W-->>B: HTML shell: header, breadcrumb, title, details, sessions skeleton
        W->>A: schedule.list (inside a Suspense boundary)
        alt sessions arrive
            A-->>W: sessions
            W-->>B: streamed sessions replace the skeleton
        else the call fails after the shell was sent
            W-->>B: route error page replaces the page content under the header, status stays 200
        end
    end
    B->>W: Try again (retry: refresh and reset)
    Note over B,W: a new request, so a new set of API calls
```

The page sends the part it can build from the course alone, then streams the sessions behind a loading skeleton. A course that does not exist is answered with 404 before the first byte, while an error after the shell was sent can only replace the content, because the status line has already gone out. The home, schedule and course list pages work the same way, with all of their data inside Suspense boundaries.

Source files:

- [`apps/web/src/app/[locale]/courses/[courseId]/page.tsx`](../../apps/web/src/app/%5Blocale%5D/courses/%5BcourseId%5D/page.tsx): the course page and its Suspense boundary
- [`apps/web/src/lib/api.ts`](../../apps/web/src/lib/api.ts): the typed API helpers, cached per request, with `NOT_FOUND` turned into a 404
- [`apps/web/src/components/RouteError.tsx`](../../apps/web/src/components/RouteError.tsx) and the `error.tsx` files: the error page and retry
- [`apps/web/src/app/[locale]/not-found.tsx`](../../apps/web/src/app/%5Blocale%5D/not-found.tsx): the localized page-not-found page
