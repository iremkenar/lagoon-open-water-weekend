# 0038: Hosting the demo on Vercel and Render's free tiers

- Status: accepted
- Date: 2026-10-19

## Context
The demo had to be reachable without cloning the repository. It has two Next.js apps, a long-running Node API with a WebSocket and a SQLite file, and it must cost nothing.

## Options considered
1. GitHub Pages. Rejected: it serves static files only and cannot run the API, the WebSocket or the server-rendered apps.
2. One host for all three apps. Rejected: the two Next.js apps and the long-running API have different needs, and one host would mix the build and run settings of three apps. Not verified: whether any single free tier would have fit all three.
3. Fly.io or Railway for the API. Not chosen: their free offers were not compared in detail, and Render's free web service deploys from a `render.yaml` in the repository. Not verified: their current terms.
4. Vercel for the two Next.js apps and Render for the API. Chosen.

## Decision
The website and the CMS are two Vercel Hobby projects with the root directories `apps/web` and `apps/cms`. The API is one Render Free web service defined in `render.yaml`, with a health check at `/healthz`. The hosted app uses the fake sign-in provider mounted in the API under `/demo-oauth`, with two logins, instead of a real OAuth App. This avoids registering an application with a third party and keeping a client secret for a public demo. The clock is pinned to the event weekend, the database is rebuilt from the seed on every start, and public editing is accepted ([hosting](../hosting.md)).

## Consequences
- Good: no cost; the Render service redeploys on each commit (`autoDeployTrigger`); no secret value is in the repository because Render generates the three secrets and the rest is entered by hand.
- Bad: the free API sleeps after about 15 idle minutes and takes about a minute to wake; edits are lost on restart; anyone can edit as `demo-organizer`; all visitors share one client address at the API, so `LIVE_MAX_PER_CLIENT` is raised and `TRUST_PROXY` is on ([security](../security.md#limitations)).
- The fake provider is not a test of the real provider flow, which was not run against GitHub.
- Vercel Hobby is for non-commercial use. The free-tier terms were not verified here.

## Links
- [`hosting.md`](../hosting.md), [`render.yaml`](../../render.yaml), [`security.md`](../security.md)
- [0037 Better Auth sessions with a short-lived access JWT](0037-better-auth-sessions-with-a-short-lived-access-jwt.md)
