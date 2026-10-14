# 0033: Redis only as a scaling decision

- Status: accepted
- Date: 2026-10-14

## Context
The demo race runs in one API process. Runs are kept in that process's memory, so a resume that reaches another process would not find its run. Keeping several processes in step is a common reason to add Redis.

## Options considered
1. Run Redis and keep the runs, or publish updates, through it. Rejected for now: nothing in this project needs more than one process, and a service to run and test would be added for a scenario that is not built.
2. Route a returning browser to the same process (sticky routing). Not built: it needs a load balancer, which the demo does not have.
3. Put the start time inside the run id and sign it, so any process can resume any run without a store. Not built: it removes the need for shared state for the demo race, and it is the first thing to try before Redis.
4. One process and a documented limit. Chosen.

## Decision
Do not add Redis. The server runs as one process, and a resume that cannot find its run is answered with `expired`. Redis would be adopted if a second process or a real publish path (live timing records from operators) were added: its pub/sub would carry updates between processes, and a shared key would hold run state if signed run ids were not enough.

## Consequences
- Good: no extra service, nothing to start for the demo or the tests.
- Bad: the plan's criterion of two realtime instances kept in step through Redis is not met, and a deployment with more than one process would show "Demo ended, start again" on some reconnects.

## Links
- [Realtime demo race](../realtime.md), [`live.ts`](../../apps/api/src/live.ts)
