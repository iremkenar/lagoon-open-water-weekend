# A result is ranked only when it is finished, and every other status has a fixed display order

```mermaid
flowchart LR
  time["Finish time and course"] --> limit{"statusForFinish:<br/>time over the limit?"}
  limit -->|no| finished
  limit -->|yes| OTL
  subgraph ranked["Ranked by finish time"]
    finished
  end
  subgraph unranked["Listed after the finishers, in this order"]
    direction LR
    DNF --> OTL --> DSQ --> DNS
  end
```

Read the left side as how a recorded finish time becomes `finished` or `OTL`: a time equal to the limit is still `finished`, and a course without a limit never produces `OTL`. Read the right side as how a course is listed: finishers first, ranked by time, then the other four statuses in the order DNF, OTL, DSQ, DNS, with ties broken by bib.

`statusForFinish` is a function with unit tests and is not called by the API yet; results are stored with their status already set.

Source: [`status.ts`](../../packages/shared/src/status.ts), [`courses.ts`](../../packages/shared/src/domain/courses.ts), [`non-finishers.ts`](../../packages/shared/src/domain/non-finishers.ts), [`ranking.ts`](../../packages/shared/src/domain/ranking.ts).
