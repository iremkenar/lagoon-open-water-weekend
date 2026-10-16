# Security

How the editor and the API are protected: sign-in, sessions, roles, request checks, rate limits and the content security policy. The scope is the editor procedures and the CMS. The public site only receives its read-only procedures and has no sign-in.

## Sign-in flow

Organizers sign in with OAuth 2.0 through the authorization code flow with `state` and PKCE (S256).

1. The browser opens `/auth/login` on the CMS. The proxy forwards it to the API ([`oauth.ts`](../apps/api/src/oauth.ts)), which creates a random `state` and a PKCE verifier, stores both in the short-lived `lagoon_oauth` cookie (10 minutes, `Path=/auth`, httpOnly) and redirects to the provider.
2. The provider redirects to `/auth/callback` with a code and the same `state`.
3. The API compares the `state` with the cookie, exchanges the code and the verifier for a provider token, reads the user's login, discards the provider token and checks the login against `ORGANIZER_LOGINS` (case-insensitive).
4. An allowed login gets the access and refresh cookies and a redirect to `/editor`. Any other login is redirected to `/editor?signin=denied` with no session cookies. A state mismatch, a missing cookie or code, or a provider error redirects to `/editor?signin=failed`.

The browser never holds a token it can read. The editor asks `/auth/session` who is signed in and sends cookies with each call.

### Providers

The provider is configuration: `OAUTH_AUTHORIZE_URL`, `OAUTH_TOKEN_URL`, `OAUTH_USER_URL`, `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`, `OAUTH_REDIRECT_URI` and `ORGANIZER_LOGINS`. If none is set, `/auth/login` and `/auth/callback` answer 503; if only some are set, the API refuses to start.

- **Local fake provider** ([`fake-oauth-provider.ts`](../apps/api/src/fake-oauth-provider.ts)): authorize, token and user endpoints in memory, with two logins to choose from. It checks the client secret, the PKCE verifier, the redirect URI and that a code is used once. The browser tests use it.
- **GitHub**: not called by any test or script here. Switching is a configuration change: authorize URL `https://github.com/login/oauth/authorize`, token URL `https://github.com/login/oauth/access_token`, user URL `https://api.github.com/user`, the client ID and secret of an OAuth App, and its registered callback URL as `OAUTH_REDIRECT_URI`. GitHub's documentation states that PKCE is supported and that the client secret is still required for the web flow. Not verified: whether `/user` returns the login with an empty scope; if it does not, the scope `read:user` is the next thing to try.

### Demonstration mode

`npm run demo` ([`scripts/demo.mjs`](../scripts/demo.mjs)) starts the fake provider and the three apps with fixed fake values (client ID, client secret, `JWT_SECRET`, `ORGANIZER_LOGINS`) set for those processes only. **The demonstration values are for demonstration only and must never be used in production.** No secret is a default anywhere else: the API refuses to start without `JWT_SECRET` (at least 32 characters), and the tests and the Playwright configuration use their own obviously fake values.

## Sessions and cookies

Tokens are JWTs signed with HS256 by `jose` ([`tokens.ts`](../apps/api/src/tokens.ts)). Verification pins the algorithm, the issuer and the token use, so a refresh token is never accepted as an access token and the reverse.

| Cookie | Lifetime | Path | Holds |
| --- | --- | --- | --- |
| `lagoon_access` | 10 minutes | `/` | Access token with the login and role |
| `lagoon_refresh` | 7 days | `/auth` | Refresh token with a unique id |
| `lagoon_oauth` | 10 minutes | `/auth` | `state` and PKCE verifier during sign-in |

All three are `HttpOnly` and `SameSite=Lax`, and `Secure` when the request is HTTPS (behind a proxy, only when `TRUST_PROXY=1` and `x-forwarded-proto` says so). `/auth/refresh` rotates the pair: a refresh token works once, and a second use answers 401 and clears the cookies. `/auth/logout` revokes the refresh token and clears the cookies.

## Roles

`roleProcedure` ([`trpc.ts`](../packages/shared/src/trpc.ts)) answers 401 without a session and 403 for a role outside the list. Only the four editor procedures are protected; the seven read procedures are public, as spectators need no sign-in.

| Procedure | Organizer | Timing operator | Marshal | Swimmer |
| --- | --- | --- | --- | --- |
| `editor.entrants`, `editor.updateEntrant` | yes | no | no | no |
| `editor.results`, `editor.updateResult` | yes | yes | no | no |

Marshal and swimmer exist in the role type and in the middleware tests, but no procedure uses them yet, and sign-in only assigns the organizer role.

## CSRF

Cookies are sent automatically, so a request that changes data and carries a session cookie must come from an allowed origin ([`csrf.ts`](../apps/api/src/csrf.ts)): the `Origin` header has to equal an entry of `ALLOWED_ORIGINS` exactly, otherwise the API answers 403. A missing origin is refused. Safe methods, requests without a session cookie and requests with an `Authorization` header are not checked, since a cross-site page cannot set that header. `SameSite=Lax` is a second layer. No client sends an `Authorization` header since the operator token was removed, so that exemption is not used.

## Rate limits

An in-memory fixed window ([`rate-limit.ts`](../apps/api/src/rate-limit.ts)) allows 30 requests a minute on the `/auth` routes (reads of `/auth/session` are not counted) and 60 a minute on requests that change data, answering 429 with `Retry-After`. The client is the socket address. With `TRUST_PROXY=1` it is the `x-client-address` header that the CMS proxy sets from `x-forwarded-for` and from nothing the browser sent. A check in a production build showed that Next.js sets `x-forwarded-for` itself on a request to a route handler: the stub API behind the proxy received the real client address. Without `TRUST_PROXY=1`, every CMS user shares the proxy's address and one bucket.

## Content security policy

[`proxy.ts`](../apps/cms/src/proxy.ts) in the CMS creates a nonce for each request, as described in the Next.js guide shipped with the installed version (16.4.0): the proxy sets the policy on the request and the response, and Next.js applies the nonce to its own scripts and styles. This needs dynamic rendering; every CMS page is dynamic because the root layout reads a cookie. The policy ([`csp.ts`](../apps/cms/src/lib/csp.ts)) allows scripts and styles from the site with the nonce only (`strict-dynamic` for scripts, `unsafe-eval` in development only) and sets `connect-src`, `img-src`, `font-src` and `form-action` to the site, `object-src` to none and `frame-ancestors` to none. `next.config.ts` adds `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. The public site has no nonce policy and no added headers yet.

## Limitations

- The database file path comes from `DATABASE_PATH`, which only whoever starts the API sets; no request can choose it. The file has the permissions of the account that runs the API, and it is not encrypted ([database](database.md#limitations)).
- Used refresh tokens and rate-limit counters are kept in memory, not in the database. After an API restart a refresh token that was already used works once more, and counters start at zero. They are not shared between API instances.
- Sessions cannot be revoked before they expire, except a refresh token at logout. Replaying a rotated refresh token is refused, but the token issued in its place stays valid. Removing a login from `ORGANIZER_LOGINS` ends its session at the next refresh, not at once.
- The rate-limit address is the first `x-forwarded-for` entry, which a client can set unless the platform in front overwrites it. With `TRUST_PROXY=1` the API must not be reachable except through the proxy.
- Only the organizer role can sign in, from an allowlist of logins.
- The public site has no sign-in, nonce policy or added headers.
- The development API returns error stack traces. The API uses the tRPC standalone adapter with no error formatter, and tRPC adds `stack` to the error response unless `NODE_ENV` is `production`; `npm run demo` does not set it. A public deployment must set `NODE_ENV=production` or format errors without stacks.

## Screenshot

![The editor page for a visitor login, with the message that the account is not on the organizer list and a Sign in button](media/visitor-refused.png)

A visitor login is refused.

## OWASP Top 10 (2021)

| Item | Status here |
| --- | --- |
| A01 Broken access control | Roles in procedure middleware, tested for every editor procedure. |
| A02 Cryptographic failures | HS256 with a secret of at least 32 characters from the environment; cookies are `Secure` over HTTPS. |
| A03 Injection | Zod validates every procedure input; the store sends values to SQLite as bound parameters; React escapes text; tests render hostile names as text. |
| A04 Insecure design | Short-lived access tokens, single-use refresh tokens, an allowlist for organizers. |
| A05 Security misconfiguration | The API refuses to start without a secret; CSP and static headers on the CMS; the public site is not covered yet. |
| A06 Vulnerable and outdated components | Versions are pinned; an audit step in CI is not part of this piece. |
| A07 Identification and authentication failures | Authorization code flow with `state` and PKCE; rate-limited sign-in; no passwords stored. |
| A08 Software and data integrity failures | Lockfile in the repository; signed tokens with a pinned algorithm. |
| A09 Security logging and monitoring failures | Not covered: the API logs no security events. |
| A10 Server-side request forgery | The only outgoing calls go to the configured provider URLs; the CMS proxy cannot change the API host. |

## Tests

Unit tests cover tokens, cookies, the origin rule, the rate limiter, session lookup, the sign-in flow against the fake provider, the settings, the policy and the headers. Component tests render hostile text. Three browser tests cover a login that is not allowed, a cross-origin mutation with a valid cookie (403) and a hostile name with per-request nonces; a fourth covers the full sign-in, save and sign-out. See [testing](testing.md).

## Alternative not chosen

Better Auth, a full authentication library. It manages users, sessions and accounts through a database adapter. This project has no database and one allowlisted role, and the point of the piece is to build and test the token, cookie and request checks directly. Better Auth's documentation was not reviewed for this decision. See [decision 0031](decisions/0031-hand-built-sessions-and-a-local-demo-provider.md).
