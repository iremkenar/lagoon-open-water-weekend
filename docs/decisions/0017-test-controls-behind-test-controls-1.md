# 0017: Test controls behind TEST_CONTROLS=1

- Status: accepted
- Date: 2026-10-11

## Context
Tests need a fixed clock (`NOW`) so the course status is repeatable, and a response delay (`TEST_API_DELAY_MS`) so a loading skeleton can be observed. Both change how the API behaves, and a stray `NOW` in a real deployment would freeze the public clock.

## Options considered
1. Honour both only when `TEST_CONTROLS=1` is set, and refuse to start if either is set without it. Chosen.
2. Gate on `NODE_ENV`. Rejected: `next start` always runs with `NODE_ENV=production`, including in the end-to-end tests.
3. No guard, with the settings documented. Rejected: it would be easy to leave one set by mistake.
4. Read a clock or delay from a request header. Rejected: a caller could then change what every visitor sees.

## Decision
`readConfig` in the API refuses to start, with one line and exit code 1, when `NOW` or `TEST_API_DELAY_MS` is set and `TEST_CONTROLS` is not `1`. A `TEST_CONTROLS` value other than `1`, `0` or empty is an error. The delay is capped at 10 000 ms, `NOW` must be a real calendar moment with a UTC offset, and values in messages are JSON-quoted so each message stays on one line. Only the API process reads these variables. The Playwright configuration sets them on the API it starts, and the CI job sets `TEST_CONTROLS` for the browser tests.

## Consequences
- Good: a deployment that sets `NOW` by accident fails at start-up instead of showing a frozen clock.
- Good: the clock and the delay come from the process environment only, and a test sends a clock in a query and a header to prove they are ignored.
- Bad: `TEST_CONTROLS=1` is a convention, so setting it in a deployment would switch the controls on.
- Bad: the setting is separate from `NODE_ENV`, so there are two flags to keep in mind.

## Links
- [`config.ts`](../../apps/api/src/config.ts), [`server.ts`](../../apps/api/src/server.ts), [`playwright.config.ts`](../../playwright.config.ts)
- Commits `15e0fc8`, `7257832`, `ea9aa37`
