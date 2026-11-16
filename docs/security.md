# Security

How the editor and the API are protected: sign-in, sessions, roles, request checks, rate limits and the content security policy. The scope is the editor procedures and the CMS. The public site only receives its read-only procedures and has no sign-in.

## Sign-in flow

Organizers sign in with OAuth 2.0 through the authorization code flow with `state` and PKCE (S256). [Better Auth](https://www.better-auth.com) (1.7.7, in `apps/api` only) runs the flow with its generic OAuth plugin ([`better-auth.ts`](../apps/api/src/better-auth.ts)) and keeps users, accounts and sessions in the SQLite database ([database](database.md)).

1. The editor posts to `/auth/sign-in/social` on the CMS. The proxy forwards it to the API, where Better Auth creates `state` and a PKCE verifier, stores the state data and the verifier in a `verification` row for ten minutes, sets the `state` value in a signed `lagoon.state` cookie for five minutes and answers with the provider address. The browser navigates there.
2. The provider redirects to `/auth/callback/provider` with a code and the same `state`.
3. Better Auth checks the `state`, exchanges the code and the verifier, and reads the profile from the user URL. The profile has only a `login`; the code maps it to the user id and name, with the placeholder email `<login>@users.invalid`, because Better Auth requires an email on every user.
4. A login on `ORGANIZER_LOGINS` (case-insensitive) gets a user row, a session row and the `lagoon.session_token` cookie, and a redirect to `/editor`. Any other login is redirected to `/editor?error=unable_to_create_user` (a new login) or `unable_to_create_session` (a known user who has left the list) with no session and no cookie. A state mismatch or a provider error does not use that code.
5. The editor then posts to `/auth/access`. The API checks the session and the allowlist again and sets the access cookie.

The browser never holds a token it can read: the proxy forwards only the routes the editor uses, and not Better Auth's `get-session`, whose answer includes the session token. Telling a denied login from a failed one depends on that code, and the same codes would also appear if the database failed while creating the user or the session.

### Providers

The provider is configuration: `OAUTH_AUTHORIZE_URL`, `OAUTH_TOKEN_URL`, `OAUTH_USER_URL`, `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`, `OAUTH_REDIRECT_URI` (the CMS address plus `/auth/callback/provider`), `ORGANIZER_LOGINS`, `BETTER_AUTH_SECRET` and `AUTH_BASE_URL` (the CMS origin). If no provider is set, the sign-in routes answer 503; if only some settings are set, the API refuses to start.

- **Local fake provider** ([`fake-oauth-provider.ts`](../apps/api/src/fake-oauth-provider.ts)): authorize, token and user endpoints in memory, with two logins to choose from. It checks the client secret, the PKCE verifier, the redirect URI and that a code is used once. The tests and the browser tests use it as a separate process (`npm run fake-oauth -w @lagoon/api`). The API can also serve it under `/demo-oauth/` when `FAKE_OAUTH_LOGINS` is set, which is how `npm run demo` and the [hosted demonstration](hosting.md) run it. The mounted pages are outside the sign-in rate limit.
- **GitHub**: not called by any test or script here. Switching is a configuration change: authorize URL `https://github.com/login/oauth/authorize`, token URL `https://github.com/login/oauth/access_token`, user URL `https://api.github.com/user`, the client ID and secret of an OAuth App, and its registered callback URL. Not verified: whether `/user` returns the login with an empty scope; if it does not, the scope `read:user` is the next thing to try.

### Demonstration mode

`npm run demo` ([`scripts/demo.mjs`](../scripts/demo.mjs)) starts the three apps, with the API serving the fake provider, and fixed fake values (client ID, client secret, `JWT_SECRET`, `BETTER_AUTH_SECRET`, `ORGANIZER_LOGINS`) set for those processes only. **The demonstration values are for demonstration only and must never be used in production.** No secret is a default anywhere else: the API refuses to start without `JWT_SECRET` and, with a provider, without `BETTER_AUTH_SECRET` (both at least 32 characters), and the tests and the Playwright configuration use their own obviously fake values.

## Sessions and tokens

Two credentials work together. The long-lived one is Better Auth's session: an opaque token in the `lagoon.session_token` cookie that points to a row in the `session` table. It lasts 7 days, can be revoked by deleting the row, and plays the part a refresh token would. The short-lived one is a JWT signed with HS256 by `jose` ([`tokens.ts`](../apps/api/src/tokens.ts)) with the login and the role, in the `lagoon_access` cookie. Verification pins the algorithm, the issuer and the token use. Only this JWT is checked on tRPC calls ([`session.ts`](../apps/api/src/session.ts)), so procedures never query the session table.

| Cookie | Lifetime | Path | Holds |
| --- | --- | --- | --- |
| `lagoon_access` | 10 minutes | `/` | Access JWT with the login and role |
| `lagoon.session_token` | 7 days | `/` | Better Auth session token |
| `lagoon.state` | 5 minutes | `/` | Signed `state` value during sign-in. The PKCE verifier is in the `verification` row, not in a cookie |

All are `HttpOnly` and `SameSite=Lax`, and `Secure` when the request is HTTPS (behind a proxy, only when `TRUST_PROXY=1` and `x-forwarded-proto` says so; Better Auth then prefixes its cookies with `__Secure-`).

- `POST /auth/access` ([`auth.ts`](../apps/api/src/auth.ts)) reads the Better Auth session, checks the login against `ORGANIZER_LOGINS` and sets the access cookie. Without a session, or with a login that has left the list, it answers 401 and clears the cookie. The editor calls it on load and again after a 401 from a procedure; a second 401 within ten seconds ends the session.
- `POST /auth/logout` deletes the Better Auth session and clears the access cookie.

## Roles

`roleProcedure` ([`trpc.ts`](../packages/shared/src/trpc.ts)) answers 401 without a session and 403 for a role outside the list. Only the four editor procedures are protected; the seven read procedures are public, as spectators need no sign-in.

| Procedure | Organizer | Timing operator | Marshal | Swimmer |
| --- | --- | --- | --- | --- |
| `editor.entrants`, `editor.updateEntrant` | yes | no | no | no |
| `editor.results`, `editor.updateResult` | yes | yes | no | no |

Marshal and swimmer exist in the role type and in the middleware tests, but no procedure uses them yet, and sign-in only assigns the organizer role.

## CSRF

Cookies are sent automatically, so a request that changes data and carries a session cookie must come from an allowed origin ([`csrf.ts`](../apps/api/src/csrf.ts)): the `Origin` header has to equal an entry of `ALLOWED_ORIGINS` exactly, otherwise the API answers 403. A missing origin is refused. The cookies that count are `lagoon_access`, `lagoon.session_token` and `__Secure-lagoon.session_token`. Safe methods and requests without a session cookie are not checked; there is no other exception. This rule covers the procedures and the routes above. Better Auth additionally checks the origin on its own routes against its trusted origins, which are the same `ALLOWED_ORIGINS`. `SameSite=Lax` is a second layer.

## Rate limits

An in-memory fixed window ([`rate-limit.ts`](../apps/api/src/rate-limit.ts)) allows 30 requests a minute on the `/auth` routes and 60 a minute on requests that change data, answering 429 with `Retry-After`. The client is the socket address. With `TRUST_PROXY=1` it is the `x-client-address` header that the CMS proxy sets from `x-forwarded-for` and from nothing the browser sent. A check in a production build showed that Next.js sets `x-forwarded-for` itself on a request to a route handler: the stub API behind the proxy received the real client address. Without `TRUST_PROXY=1`, every CMS user shares the proxy's address and one bucket. Better Auth has its own rate limiter; it is not configured here and runs with its defaults, so the limiter above is the one the tests rely on.

## Request body limit

A request body may not exceed 100 KiB (102,400 bytes), for the procedures and the `/auth` routes alike. Two mechanisms work together in [`server.ts`](../apps/api/src/server.ts):

- A declared `Content-Length` over the limit is answered with 413 near the top of the request handler, before the rate limiter, the origin rule and the handlers. The response carries `Connection: close`, so the socket is closed after the answer. The handler never reads the body. The health check and the mounted demonstration provider run before it and are not affected.
- `maxBodySize` of the tRPC standalone adapter (available in the installed @trpc/server 11.19.0) stops a chunked body, which declares no length, once it grows past the same size, with 413.

[`server.test.ts`](../apps/api/src/server.test.ts) checks an oversized declared body on a procedure and on `/auth/logout`, the `Connection: close` header on the 413, a body of exactly 100 KiB on both (not refused), and a chunked body of 200 KiB on a procedure. The reasons for the two mechanisms are in [decision 0039](decisions/0039-body-limit-with-two-mechanisms-and-a-blocking-audit-step.md). Behaviour at the edges is listed under [Limitations](#limitations).

## Content security policy

[`proxy.ts`](../apps/cms/src/proxy.ts) in the CMS creates a nonce for each request, as described in the Next.js guide shipped with the installed version (16.4.6): the proxy sets the policy on the request and the response, and Next.js applies the nonce to its own scripts and styles. This needs dynamic rendering; every CMS page is dynamic because the root layout reads a cookie. The policy ([`csp.ts`](../apps/cms/src/lib/csp.ts)) allows scripts and styles from the site with the nonce only (`strict-dynamic` for scripts, `unsafe-eval` in development only) and sets `connect-src`, `img-src`, `font-src` and `form-action` to the site, `object-src` to none and `frame-ancestors` to none. `next.config.ts` adds `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. The public site sends the same three static headers, from its own [`security-headers.ts`](../apps/web/src/lib/security-headers.ts) through `headers()` in its `next.config.ts`. On a production build all three were present on a page in each language, the manifest, the service worker, `robots.txt` and a redirect. The public site has no content security policy; that is a stated limitation below.

## Limitations

- The database file path comes from `DATABASE_PATH`, which only whoever starts the API sets; no request can choose it. The file has the permissions of the account that runs the API, and it is not encrypted ([database](database.md#limitations)). It now also holds session tokens.
- Rate-limit counters are kept in memory, start at zero after a restart and are not shared between API instances.
- Signing out or deleting a session stops new access tokens at once, but an access token that was already issued works until it expires, at most 10 minutes. Removing a login from `ORGANIZER_LOGINS` has the same delay.
- The refresh credential is an opaque session, not a JWT, which differs from the first plan of access and refresh JWTs ([decision 0037](decisions/0037-better-auth-sessions-with-a-short-lived-access-jwt.md)).
- The authentication tables were written by hand and compared with the table definitions and the Drizzle schema generator of the installed Better Auth 1.7.7, read from the package; the command line tool was not run. They match its core tables except for the index names (`session_user_id_idx` and `account_user_id_idx`, where the generator names them `session_userId_idx` and `account_userId_idx`) and the generator's default timestamps on the `created_at` and `updated_at` columns and its `$onUpdate` on the `updated_at` columns. Those only matter for inserts that bypass the adapter. The schema was left as it is on purpose.
- Better Auth's own rate limiter is not configured and runs with its defaults. The limiter in front of `/auth/*` is the one in [`rate-limit.ts`](../apps/api/src/rate-limit.ts).
- A chunked request body on an `/auth` route is not size-checked. The `Content-Length` check needs a declared length, and `maxBodySize` belongs to the tRPC handler only. A stream counter would close the gap and was not built.
- A chunked body on a procedure is only counted when tRPC reads it, and tRPC checks the session first. An unauthenticated chunked body is therefore never counted: the request is answered 401 and Node discards the unread data. Memory use for this case was not measured, and the chunked test signs in for that reason.
- A request refused for its declared size is answered before the rate limiter, so it does not count against the client's quota. The refusal is cheap, because the handler reads no body and the connection is closed. A client that is still sending may see the connection reset before it reads the 413; this was not tested.
- A `Content-Length` that is not a number is not treated as oversized by the API. Node's HTTP parser rejects a malformed header before the handler runs; this was not tested here.
- The 100 KiB limit is fixed in the code and has no setting.
- With `TRUST_PROXY=1` the rate-limit address is the `x-client-address` header, which the CMS proxy sets from the first `x-forwarded-for` entry. A caller that reaches the API directly can set that header itself and avoid the per-client limits, so the setting is only safe when the API is reachable through the proxy alone. A hosted demonstration needs `TRUST_PROXY=1` for the `Secure` flag of the access cookie, yet its API is public: the per-client limits can be avoided, and only the total limit on socket connections holds. Browser requests that go straight to the API (the WebSocket and the provider pages) carry no such header and are counted under the address of the connection, which on a hosting platform is the platform's proxy, so all visitors share one count. A hosted demonstration therefore raises `LIVE_MAX_PER_CLIENT`. The limits are demonstration grade.
- The `Secure` flag of the access cookie follows the request (and `TRUST_PROXY`), while Better Auth decides its own cookie from the scheme of `AUTH_BASE_URL`. Behind HTTPS, set both consistently. `AUTH_BASE_URL` is not checked against `ALLOWED_ORIGINS`.
- Only the organizer role can sign in, from an allowlist of logins. On the hosted demo the allowlist holds `demo-organizer`, and the fake provider lets anyone choose that login, so anyone can edit entrants and results. This is accepted for the demo and the data is reseeded on every start ([hosting](hosting.md#limitations)).
- On the hosted demo the session and access cookies belong to the CMS domain (`lagoon-cms.vercel.app`), because the sign-in routes are reached through the CMS proxy. Checked in the browser on 2026-10-19: `lagoon_access` and `__Secure-lagoon.session_token` are both `HttpOnly`, `Secure` and `SameSite=Lax`. The website, on another Vercel domain, never receives them.
- The public site has no sign-in and no content security policy. It only sends the three static headers. A policy for it was not built in this piece, so nothing in the browser limits where its scripts and styles may come from.
- The dependency audit covers production dependencies at the `high` level. Four moderate advisories under `drizzle-kit` and its esbuild loader remain and do not fail the step. The result depends on the advisory database at the time of the run, so a new advisory can fail a pull request that changed nothing.
- The development API returns error stack traces. The API uses the tRPC standalone adapter with no error formatter, and tRPC adds `stack` to the error response unless `NODE_ENV` is `production`; `npm run demo` does not set it. A public deployment must set `NODE_ENV=production` or format errors without stacks. The hosted API sets it in `render.yaml`; on 2026-10-19 a request to `/trpc/doesnotexist` on the live service returned a JSON error with `message`, `code`, `httpStatus` and `path`, and no `stack` field.

## Screenshot

![The editor page for a visitor login, with the message that the account is not on the organizer list and a Sign in button](media/visitor-refused.png)

A visitor login is refused.

## OWASP Top 10 (2021)

| Item | Status here |
| --- | --- |
| A01 Broken access control | Roles in procedure middleware, tested for every editor procedure. |
| A02 Cryptographic failures | HS256 with a secret of at least 32 characters from the environment; cookies are `Secure` over HTTPS. |
| A03 Injection | Zod validates every procedure input; the store sends values to SQLite as bound parameters; React escapes text; tests render hostile names as text. Request bodies over 100 KiB are refused with 413 before any parsing. |
| A04 Insecure design | A short-lived access token, a revocable server-side session, an allowlist for organizers. |
| A05 Security misconfiguration | The API refuses to start without its secrets; CSP and static headers on the CMS; the same static headers on the public site, which has no CSP. |
| A06 Vulnerable and outdated components | Versions are pinned; `npm audit --audit-level=high --omit=dev` runs as a blocking CI step and exited 0 on 2026-11-16 after `next` 16.4.6 and `zod` 4.6.7; `engines` requires Node 22.23.5 or newer on 22, or 24.22.3 or newer on 24. |
| A07 Identification and authentication failures | Authorization code flow with `state` and PKCE through Better Auth; rate-limited sign-in; no passwords stored. |
| A08 Software and data integrity failures | Lockfile in the repository; signed tokens with a pinned algorithm. |
| A09 Security logging and monitoring failures | Not covered: the API logs no security events. |
| A10 Server-side request forgery | The only outgoing calls go to the configured provider URLs; the CMS proxy cannot change the API host. |

## Tests

Unit tests cover the access token, cookies, the origin rule, the rate limiter, session lookup, the sign-in flow and the access endpoint against the fake provider and an in-memory database, the settings, the policy, the headers of both apps and the body limit over HTTP. The workflow test checks that the audit step exists. Component tests render hostile text and the sign-in button. Three browser tests cover a login that is not allowed, a cross-origin mutation with a valid cookie (403) and a hostile name with per-request nonces; a fourth covers the full sign-in, save and sign-out. See [testing](testing.md).

## Library choice

Better Auth replaced the hand-built flow, sessions and user storage. The access JWT stays hand-built because the library's own JWT plugin issues one 15-minute token from an endpoint, not a cookie, and has no refresh token. See [decision 0037](decisions/0037-better-auth-sessions-with-a-short-lived-access-jwt.md), which supersedes [decision 0031](decisions/0031-hand-built-sessions-and-a-local-demo-provider.md).
