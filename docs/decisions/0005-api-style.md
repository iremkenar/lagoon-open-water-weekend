# 0005: API style for the browser-facing API

- Status: accepted
- Date: 2026-10-09

## Context

Two Next.js apps need a typed API over a small, fixed set of read procedures, and the project requires that no API types are written by hand. Both apps, the server and the shared router are TypeScript in one repository. The comparison is in [api-styles.md](../api-styles.md).

## Options considered

1. tRPC: types are inferred from the router, validation sits next to each procedure, no schema or generated files. Chosen.
2. GraphQL: language-neutral schema and client-chosen fields. It adds a schema, resolvers and usually code generation, for flexibility the two pages do not need.
3. gRPC with gRPC-Web: strong contracts and streaming. It needs `.proto` files, generated stubs and a browser variant, and suits calls between backend services better than a server-rendered web app.
4. REST described with OpenAPI: a widely understood standard for outside consumers. Types would come from a spec that has to be generated or maintained, which the no-hand-written-types requirement rules out as the primary approach.

## Decision

Use tRPC for the browser-facing API. Keep GraphQL, gRPC and OpenAPI as options if a non-TypeScript or third-party consumer appears.

## Consequences

- Good: a change to a procedure shows up as a type error in every app that uses it.
- Good: validation and types come from one Zod definition.
- Bad: the contract is a TypeScript type, so non-TypeScript consumers cannot use it directly.
- Bad: the wire format is tRPC's own convention (procedure path and JSON), not a published standard.
- Bad: GraphQL and gRPC were compared from documentation only and were not prototyped.

## Links

- [api-styles.md](../api-styles.md), [trpc.md](../trpc.md)
- Commits `e03d8b5`, `a9c2832`
