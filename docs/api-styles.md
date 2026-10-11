# API styles: tRPC, GraphQL and gRPC

## Overview

The browser-facing API of this project is built with tRPC (see [trpc.md](trpc.md)). This document compares it with two other widely used API styles, GraphQL and gRPC, and explains why tRPC was chosen. The decision is recorded in [0005](decisions/0005-api-style.md).

The code samples for GraphQL and gRPC are illustrative sketches of how those styles could describe this project's two procedures (`schedule.list` and `results.list`). They are not in the repository and were not run.

## How each style works

### tRPC

Procedures are TypeScript functions grouped into a router. Each procedure declares an input validator and an output validator (here Zod) and a handler. A client created with `createTRPCClient<AppRouter>` calls them as `client.results.list.query({ courseId })`. The only thing the client imports from the server is the type `AppRouter`, so input and output types flow from the server code with no schema file and no code generation. On the wire it is HTTP with JSON: queries use GET and mutations use POST, and concurrent calls can be sent as one request by `httpBatchLink`.

### GraphQL

A schema written in the Schema Definition Language (SDL) describes types and the entry points: `Query` for reads, `Mutation` for writes, and optionally `Subscription`. A client sends a query that names exactly the fields it wants, and the server runs a resolver function for each field. The schema can be inspected at runtime (introspection), and clients commonly generate types from it.

```graphql
# Illustrative only
enum ResultStatus {
  finished
  DNF
  DNS
  DSQ
}
type Result {
  bib: Int!
  name: String!
  courseId: ID!
  status: ResultStatus!
  finishSeconds: Int
}
type Query {
  results(courseId: ID!, status: ResultStatus): [Result!]!
}
```

```graphql
query {
  results(courseId: "3km") {
    bib
    status
  }
}
```

### gRPC

A `.proto` file defines messages and services in Protocol Buffers. A service lists `rpc` methods with request and response types, and a method can be a single call or a stream in either or both directions. The compiler generates client and server stubs in each language, and messages travel in a compact binary encoding over HTTP/2. Browsers cannot make native gRPC calls, so a variant called gRPC-Web exists for them.

```proto
// Illustrative only
enum ResultStatus { RESULT_STATUS_UNSPECIFIED = 0; FINISHED = 1; DNF = 2; DNS = 3; DSQ = 4; }
message ListResultsRequest { string course_id = 1; optional ResultStatus status = 2; }
service Results { rpc ListResults(ListResultsRequest) returns (ListResultsResponse); }
```

## Comparison

|                        | tRPC                                    | GraphQL                                         | gRPC                                     |
| ---------------------- | --------------------------------------- | ----------------------------------------------- | ---------------------------------------- |
| Contract               | The router's TypeScript types           | A schema (SDL)                                  | `.proto` files                           |
| Types reach the client | By TypeScript inference, no generation  | Usually by code generation from the schema      | By generated stubs                       |
| Wire format            | HTTP and JSON                           | HTTP and JSON (one endpoint, usually POST)      | Protocol Buffers over HTTP/2             |
| Who chooses the fields | The procedure returns a fixed shape     | The client selects fields per query             | The message defines the fields           |
| Non-TypeScript clients | Not a goal of the style                 | Supported, since the schema is language-neutral | Supported, with stubs for many languages |
| Browser use            | Native                                  | Native                                          | Needs gRPC-Web                           |
| Streaming              | Not part of the request model used here | Subscriptions, if the server supports them      | Built in, in both directions             |

## How each would apply to this project

The API has two read procedures today, both over small fixed shapes, and two TypeScript consumers in the same repository.

- **tRPC** fits as built: the router is a workspace package, both apps import its type, and `RouterOutputs` gives every page its row types. Validation is declared next to each procedure.
- **GraphQL** would need a schema file, resolvers and a code generation step for the apps, and would add a query layer for flexibility the two pages do not need today. It would become more attractive if third parties or a mobile app needed to choose their own fields.
- **gRPC** would need `.proto` files, generated stubs and gRPC-Web for any browser call. It is better suited to calls between backend services, or to long-lived streams, than to pages rendered on a Next.js server. If separate backend services appear later, it is a candidate for those internal calls and does not conflict with using tRPC for the browser-facing API.

## Why tRPC for the browser-facing API

- The project requires that no API types are hand-written. tRPC derives them from the router, with no schema or generated files to keep in sync.
- Both clients and the server are TypeScript in one repository, which is the case tRPC is designed for.
- The result status is a typed union handled exhaustively. With a single TypeScript source (a Zod enum), the compiler reports every place that must change when a status is added.
- The API surface is small and fixed, so GraphQL's field selection and gRPC's binary format do not pay for their added tooling.

## Limitations

- The comparison was written from the official documentation of each style, not from building prototypes of GraphQL or gRPC for this project. Claims about how they would apply are reasoned, not measured.
- tRPC ties the API contract to TypeScript. A client in another language, or a public API for outside developers, would need a different contract, such as an OpenAPI description or GraphQL.
- Real-time updates are not part of this comparison and are not built yet. A separate decision is needed for how they are delivered.

## Related

- [trpc.md](trpc.md), [architecture.md](architecture.md)
- Decisions: [0003 router consumption](decisions/0003-router-consumption.md), [0005 API style](decisions/0005-api-style.md)
- Documentation: [tRPC](https://trpc.io/docs), [GraphQL](https://graphql.org/learn/), [gRPC](https://grpc.io/docs/), [gRPC-Web](https://grpc.io/docs/platforms/web/basics/)
