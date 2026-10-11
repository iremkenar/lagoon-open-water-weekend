# 0003: How apps consume the router

- Status: accepted
- Date: 2026-10-09

## Context

Two Next.js apps call the same API. Their input and output types must come from the API definition, with no hand-written copies, and no server code may be bundled for the browser.

## Options considered

1. Apps import `type AppRouter` from the workspace package `@lagoon/router`, and derive procedure types with `RouterInputs` and `RouterOutputs`. Chosen: the router is the only source of the types, with no generation step.
2. Generate client types from a schema (for example OpenAPI or GraphQL code generation): works for non-TypeScript clients, but adds a generation step and a schema file that can drift from the code.
3. Build and publish the router package to a registry before the apps use it: gives a stable artifact, but adds a release step to every API change in a repository that holds all consumers.

## Decision

`packages/router` exports its TypeScript source directly (`exports` points at `src/index.ts`). Apps import only types from it for the client, wrapped in `import type`, and the web and CMS clients are in files marked `server-only`.

## Consequences

- Good: a change to a procedure changes the types in both apps immediately, and `tsc` reports every break.
- Good: type-only imports are erased at compile time, so no router code is added to a client bundle.
- Bad: because the package ships source, `apps/api` runs through `tsx`, and the Next.js apps rely on Next.js compiling workspace packages. Production builds succeeded with Next.js 16.4.0 (its default bundler); other bundler configurations were not tested.
- Bad: the approach suits a monorepo where every consumer is TypeScript. An outside consumer would need a different contract.

## Links

- [`packages/router/src/router.ts`](../../packages/router/src/router.ts), [`apps/web/src/lib/trpc.ts`](../../apps/web/src/lib/trpc.ts)
- Commits `e03d8b5`, `a9c2832`, `716eb67`
- [tRPC: inferring types](https://trpc.io/docs/client/vanilla/infer-types)
