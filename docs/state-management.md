# State management

## Overview

The CMS has one page that uses client state: an editor for entrants and results at `/editor` ([`apps/cms/src/editor`](../apps/cms/src/editor)). It shows how the state is split. TanStack Query fetches the lists from the API and runs the saves. A Zustand store holds a normalized copy of the lists and the unsaved edits. One React Context holds the signed-in session. The data is synthetic, and this is a demonstration, not a timing or safety system.

## How it works

### Server state and client state

- **TanStack Query** owns what the server knows: the two lists (`editor.entrants`, `editor.results`), the loading and error states, and the save mutations ([tRPC](trpc.md) procedures, called through `@trpc/tanstack-react-query`).
- **The store** ([`state/editor-store.ts`](../apps/cms/src/state/editor-store.ts)) owns what only the browser knows: the rows by bib, and a draft for every row that was edited and not saved. A draft exists only while it differs from its row, so a row is unsaved exactly when it has a draft.
- `Workspace` sends the two lists to the store as a `hydrated` action whenever both arrive. A refetch keeps a draft that still differs from the received row and drops the others.

### Reducer actions

All edits go through one pure function, [`editorReducer`](../apps/cms/src/state/editor-reducer.ts), and the store exposes only `dispatch`.

| Action        | What it does                                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hydrated`    | Replaces both tables with the received rows, keyed by bib, and keeps the drafts that still differ                                                                         |
| `fieldEdited` | Merges changes into the row's draft. A result that is not finished loses its finish time. An edit that restores the row removes the draft. An unknown bib changes nothing |
| `reverted`    | Removes one row's draft                                                                                                                                                   |
| `saved`       | Stores the row the server returned and removes the draft, unless the draft was edited further while the save ran                                                          |

An action that changes nothing returns the same state object, so subscribers are not notified. The action type is checked for exhaustiveness at compile time.

### Memoized selectors

[`selectors.ts`](../apps/cms/src/state/selectors.ts) turns the tables and drafts into rows with a dirty flag, for all rows or for one course, and counts the unsaved rows. Each selector remembers its last arguments and returns the same array while they are unchanged, which keeps components that subscribe to the store from rendering again for unrelated changes. The memory has one slot per selector, so two components that ask the same selector for different courses at once would recompute each time.

### Devtools middleware

The store uses the Zustand `devtools` middleware so that every action appears under its type name in the Redux DevTools browser extension, which makes a sequence of edits easy to inspect while developing; it is off on the server and in production builds.

### One Context use: the signed-in session

`EditorProviders` holds the signed-in login and role in React state, read from `/auth/access`, and passes them, with a status, a notice, a `forbidden` flag and the `reportFailure`, `signIn` and `signOut` functions, through `EditorSessionContext`. The access token and the session token live in `HttpOnly` cookies that page code cannot read, so nothing is written to `localStorage` or `sessionStorage`, and a reload asks the API for the session again.

The trade-off against a store:

- A Context value is read by every consumer, and all of them render again when it changes. That is acceptable here because the value changes only on sign-in, sign-out or a refused request, and only a few components read it.
- A store lets a component subscribe to a slice with a selector, which is why the rows, which change on every keystroke, live in the store.
- The session is kept out of the store on purpose. The store is a module-level object that any code can read, and the devtools middleware records its state, so the session would be visible in the extension's history.
- The cost of Context is that its lifetime follows the provider: the session disappears with the page and is fetched again on load, and a component outside the provider cannot read it.

### How the browser reaches the API

The API sets no CORS headers, and the browser never calls it directly. The editor calls `/trpc/*` on the CMS, and the route handler [`app/trpc/[...path]/route.ts`](../apps/cms/src/app/trpc/[...path]/route.ts) forwards the call to `<API_URL>/<procedures>` through [`api-proxy.ts`](../apps/cms/src/lib/api-proxy.ts), with `API_URL` read at runtime (default `http://127.0.0.1:4000`). It passes on the method, body, content type and `Authorization` header only, never a cookie, and refuses any path that is not a single procedure path, so a request cannot change the host or scheme.

A Next.js rewrite would have been shorter, but the installed Next.js 16.4.0 reads rewrites from the routes manifest written by `next build` (`node_modules/next/dist/server/next-server.js`), so its destination is fixed at build time and the test server could not point at its own API instance.

## How to run and try it

Start the apps with the demonstration script, which also starts a local fake sign-in provider:

```bash
npm run demo
```

Open `http://localhost:3001/editor`, sign in as `demo-organizer`, pick a course, edit a row and press Save. Without a signed-in organizer or timing operator the API rejects every editor call. The edits live in the API process and are lost when it restarts.

## How it is tested

- **Unit tests:** the reducer, the store and the selectors ([`apps/cms/src/state`](../apps/cms/src/state)), the operator guard and the update procedures ([`editor.test.ts`](../packages/shared/src/editor.test.ts)), the settings and HTTP behaviour in `apps/api`, and the proxy ([`api-proxy.test.ts`](../apps/cms/src/lib/api-proxy.test.ts)).
- **Component tests** ([`EditorApp.test.tsx`](../apps/cms/src/editor/EditorApp.test.tsx)): an edit marks its row unsaved and enables Save and Revert, and requests carry no token or authorization header and nothing is kept in browser storage, and sign-out, an ended session and a role without access each show their own message. The API is replaced by a stub that answers in the tRPC format.
- **Browser tests** ([`editor.spec.ts`](../e2e/editor.spec.ts)): sign-in, an edit that is saved and still present after a reload, sign-out, a login that is not on the organizer list, a mutation from another origin, and an axe scan of the signed-in page. They run against their own API instance, so saving does not change the data the read-only tests use. Counts and coverage are in [testing](testing.md).

## Limitations and known gaps

- Sign-in uses a local demonstration provider, and the cookies are not marked `Secure` over plain HTTP in the demonstration setup ([security](security.md)).
- The editor lists course ids, not course names, and edits one row at a time. Two operators editing the same row are not detected.
- An age field ignores input that is not a whole number. A finish time can be cleared, which the server rejects for a finished result.
- Editing an entrant's course keeps the row in its saved course until the save succeeds, and then the row moves to the other course's list. Saving an entrant does not update the name or course stored on that entrant's result, because the two lists are independent records in the demonstration store.
- The Save and Revert buttons disable themselves when there is nothing to do, which drops keyboard focus to the page. Saved rows and failures are not announced, and every failed save shows the same message.
- The store is one object for the page and keeps its drafts while the page stays open, also after the session ends.
- `editor.updateResult` accepts a whole result, so a signed-in organizer can change a result's name or course, although the editor changes only the status and the finish time.
- The proxy has no timeout and no limit on the size of a request or response body. The API has no limit on the size of a request body either.
- There are no component tests for a successful save or for Revert; only the browser test covers saving.
- The devtools middleware was not run against the browser extension.
- The editor component files are covered mostly by the browser tests, so the unit coverage of `apps/cms/src/editor` is lower than that of the state files.
