# Standings for one course come from the same results in two passes: ranking finishers and ordering the rest

```mermaid
flowchart TD
  call["results.standings(courseId)"] --> filter["Results of the course"]
  entrants[("Entrants")] --> classify
  filter --> rank["rankFinishers:<br/>finished only, by time then bib,<br/>shared rank, seconds behind"]
  filter --> order["orderNonFinishers:<br/>status order, then bib"]
  rank --> classify["classifyStandings:<br/>age group per entrant,<br/>rank within each group"]
  classify --> marks["medal: age-group rank 3 or better<br/>plaque: overall rank 3 or better"]
  marks --> out["finishers"]
  order --> out2["nonFinishers"]
```

Read it from the call at the top: the course's results go down two branches, one ranking the finishers and joining them with their entrants to find age groups, the other ordering everyone who did not finish. A finisher without an entrant makes the call fail, and equal times share a rank and skip the next one both overall and within an age group.

Source: [`results.ts`](../../packages/shared/src/routers/results.ts), [`ranking.ts`](../../packages/shared/src/domain/ranking.ts), [`classification.ts`](../../packages/shared/src/domain/classification.ts), [`age-groups.ts`](../../packages/shared/src/domain/age-groups.ts), [`non-finishers.ts`](../../packages/shared/src/domain/non-finishers.ts).
