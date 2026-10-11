# 0001: Test runner

- Status: accepted
- Date: 2026-10-09

## Context

The repository is a TypeScript and ESM workspace. It needs unit and integration tests, and tests for types: the API must not use hand-written types, and the result status union must be handled exhaustively. Coverage must be measured over all source files, including files that no test imports.

## Options considered

1. Vitest: runs TypeScript and ESM directly, provides `describe`, `it` and `expect`, and has a type-test mode (`*.test-d.ts` files checked by `tsc` with `expectTypeOf`). Coverage with the `v8` provider lists untested files when `coverage.include` is set. Chosen.
2. Jest: widely used, with the same style of API. It was not tried here. It needs transform configuration for TypeScript and ESM, and a comparable type-test mode would need a separate tool (not verified against current Jest documentation).
3. Node's built-in test runner (`node:test`): no dependency, but it provides no type-test mode and less coverage tooling than the options above.

## Decision

Use Vitest 5.0.3 with `@vitest/coverage-v8` 5.0.3, both pinned to the same exact version. One root configuration runs runtime tests, type tests and coverage.

## Consequences

- Good: one runner for runtime tests and type tests; `coverage.include` makes the coverage figure cover every source file, and untested files appear at 0%.
- Good: the `createCaller` helper lets router tests run without HTTP, and the same suite also starts the real server on an ephemeral port.
- Bad: Vitest's type-test mode is described as experimental and prints a warning on every run, so the version is pinned.
- Bad: Vitest 5.0.3 requires Node `^22.12.0 || ^24.0.0 || >=26.0.0`, which sets the minimum Node version for the repository (`engines` in the root `package.json` now says `>=22.13.0` because ESLint 10 requires `^22.13.0` on Node 22).
- Bad: Coverage reports lines executed, not the quality of assertions. The browser-facing pages are at 0% until a page-level test exists.

## Links

- [`vitest.config.ts`](../../vitest.config.ts)
- Commits `6725013` (tooling), `04e25bc`, `64de79a`, `0bcaabc`, `adba20c` (tests)
- Vitest documentation: [coverage](https://vitest.dev/guide/coverage), [testing types](https://vitest.dev/guide/testing-types)
