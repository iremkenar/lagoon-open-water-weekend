# 0035: Rename the router package to shared

- Status: accepted
- Date: 2026-10-16

## Context
The workspace package `@lagoon/router` held more than routers. Of its 34 source files, 7 are routers and 3 are tRPC setup. The rest are the domain rules and schemas (17 files), the store and session types (2), the result status type (1) and the live message types and race logic (4). The name suggested a package of procedures only, and every app, the UI package and several documents depended on it ([decision 0003](0003-router-consumption.md)).

## Options considered
1. Keep `@lagoon/router`. Not chosen: the name keeps describing a seventh of the package.
2. Rename to `@lagoon/shared`. Chosen: it says what the package is, the code that the API and both Next.js apps have in common, and it changes no structure.
3. Split into a contract package (domain, types, live messages) and a routers package. Not chosen for now: it is a larger change, it moves files between packages, and `packages/ui` and the web app would need new dependency edges.

## Decision
Rename `packages/router` to `packages/shared` and the package to `@lagoon/shared`. It holds the domain logic and schemas, the `Store` and session types, the result and live message types, and the tRPC routers. `appRouter`, `AppRouter`, `RouterInputs`, `RouterOutputs` and `createCaller` keep their names, because they name the tRPC concept, not the package. The `./live` export, the type-only rule for `packages/ui` and the rule that the apps import `AppRouter` as a type are unchanged, and `tests/architecture.test.ts` checks them under the new name.

## Consequences
- Good: the package name matches its contents.
- Good: no behaviour changes. The type check, the test suite and both production builds give the same results as before.
- Bad: the earlier decision records still say `@lagoon/router` in their text. Only their links were updated so that they still resolve.
- Bad: a package called `shared` can attract unrelated code. The architecture test keeps the import rules, and a split (option 3) stays open if the package grows.

## Links
- [`packages/shared`](../../packages/shared), [`tests/architecture.test.ts`](../../tests/architecture.test.ts)
- [0003 How apps consume the router](0003-router-consumption.md)
