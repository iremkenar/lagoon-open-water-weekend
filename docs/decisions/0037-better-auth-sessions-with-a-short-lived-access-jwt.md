# 0037: Better Auth sessions with a short-lived access JWT

- Status: accepted
- Date: 2026-10-19
- Supersedes: [0031 Hand-built sessions with jose and a local demonstration provider](0031-hand-built-sessions-and-a-local-demo-provider.md)

## Context
The API now has a SQLite database ([0036](0036-sqlite-with-drizzle-and-better-sqlite3.md)), which was the reason 0031 gave for not using an authentication library. Hand-built sign-in left three weak points: refresh tokens used once lived in memory, a session could not be revoked, and the OAuth flow, the user records and the checks around them were code to maintain.

## Options considered
1. Keep the hand-built flow. Rejected: it works, but it duplicates what a maintained library does and cannot revoke a session.
2. Better Auth with its JWT plugin as the API token. Rejected: the plugin issues one token (EdDSA, 15 minutes by default) from an endpoint or a response header, not a cookie, and the documentation names no refresh token. The browser would have to hold the token in script-readable memory.
3. Better Auth for sign-in, users and the session, plus the existing hand-built `jose` access JWT. Chosen.
4. Better Auth's built-in better-sqlite3 support instead of the Drizzle adapter. Not needed: the Drizzle adapter works with the synchronous driver (checked by a test that signs in through the fake provider).

## Decision
Better Auth 1.7.7 runs the OAuth flow (generic OAuth plugin, `state`, PKCE), stores users, accounts and sessions in the existing database through Drizzle (migration 0001) and sets the `lagoon.session_token` cookie. The session is the long-lived credential and can be revoked. `POST /auth/access` checks the session and the `ORGANIZER_LOGINS` allowlist and mints the 10-minute HS256 access JWT in `lagoon_access`. tRPC verifies only that JWT. The roles, `roleProcedure`, the origin rule on cookie requests, the mutation rate limit, the WebSocket guards, the CMS proxy and the CMS content security policy are unchanged. The provider is still the local fake one; its profile has only a `login`, which becomes the user id and name, with the placeholder email `<login>@users.invalid`.

## Consequences
- Good: sessions can be revoked and sign-out deletes the row; the OAuth flow and user storage are no longer ours; the JWT stays visible and tested.
- Bad: the refresh credential is an opaque session, not a JWT, which departs from the first criterion of access and refresh JWTs. An access token already issued works until it expires (10 minutes) after a sign-out or an allowlist change.
- A denied login redirects with `error=unable_to_create_user` (new user) or `error=unable_to_create_session` (known user who left the list). A failed provider exchange does not use those codes, but a database failure while creating the user or the session would, so the editor shows "not on the organizer list" in that case too.
- Better Auth's own rate limiter is not configured and runs with its defaults. The existing in-memory limiter is the one in front of `/auth/*` and the one the tests cover.
- The hand-written authentication schema was compared with the table definitions and schema generator of the installed 1.7.7 package, read from its files, not with the output of the command line tool. It differs only in index names and in the generator's default timestamps and `$onUpdate`, which matter only for inserts that bypass the adapter ([security](../security.md#limitations)).
- Not verified: the flow against GitHub itself; the behavior of versions other than 1.7.7.

## Links
- [`security.md`](../security.md), [`better-auth.ts`](../../apps/api/src/better-auth.ts), [`auth.ts`](../../apps/api/src/auth.ts), [`tokens.ts`](../../apps/api/src/tokens.ts), [`auth-schema.ts`](../../apps/api/src/db/auth-schema.ts)
- [0036 SQLite with Drizzle and better-sqlite3](0036-sqlite-with-drizzle-and-better-sqlite3.md)
