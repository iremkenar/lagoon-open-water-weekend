# 0031: Hand-built sessions with jose and a local demonstration provider

- Status: superseded by [0037](0037-better-auth-sessions-with-a-short-lived-access-jwt.md)
- Date: 2026-10-14

## Context
The editor needs a sign-in for organizers, sessions that the browser cannot read, and roles on the editor procedures. The API has no database, and the shared operator token that guarded the editor is not a login.

## Options considered
1. An authentication library such as Better Auth. Rejected: it manages users, accounts and sessions through a database adapter, which this project does not have, and it hides the token, cookie and request checks that the piece is meant to build and test.
2. Hand-built sessions with `jose` (6.2.12, exact version, in `apps/api` only). Chosen: one small dependency for signing and verifying, and everything else is visible code with unit tests.
3. GitHub as the provider in the tests. Rejected: tests cannot sign in to GitHub, and a registered app with real credentials must not be needed to run the repository.
4. A local fake provider with two logins for tests and the demonstration. Chosen. GitHub stays a configuration change: three URLs, a client ID and secret, and a callback URL ([security](../security.md)).

## Decision
Use OAuth 2.0 with the authorization code flow, `state` and PKCE S256 against a configurable provider. Sessions are HS256 JWTs: a 10-minute access token and a 7-day single-use refresh token, in httpOnly `SameSite=Lax` cookies. Organizers are an allowlist of logins. The provider is the local fake one in tests and in `npm run demo`; GitHub is documented but not exercised. The API refuses to start without `JWT_SECRET`, and the demonstration values live only in the opt-in script.

## Consequences
- Good: no database, no account store and no real credentials anywhere in the repository; each check has a test.
- Bad: used refresh tokens and rate-limit counters live in memory, and there is no way to revoke an access token early. More providers, roles or accounts would be reason to adopt a library.
- Not verified: the flow against GitHub itself, including whether `/user` returns the login without a scope.

## Links
- [`security.md`](../security.md), [`oauth.ts`](../../apps/api/src/oauth.ts), [`tokens.ts`](../../apps/api/src/tokens.ts), [`fake-oauth-provider.ts`](../../apps/api/src/fake-oauth-provider.ts)
