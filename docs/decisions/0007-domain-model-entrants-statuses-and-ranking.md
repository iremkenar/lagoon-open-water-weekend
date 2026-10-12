# 0007: Entrants, the OTL status and tie ranking in the domain model

- Status: accepted
- Date: 2026-10-11

## Context
Ranking and age-group classification need each swimmer's age and sex, and the race rules add a fifth result status, OTL (over the time limit). Results already carry a bib, a name, a course and a finish time that exists only for finished results. The relay and the kids' fun swim are not ranked individually: the relay is timed per team, and the kids' swim is untimed with a finisher list only. The details are in [domain-model.md](../domain-model.md).

## Options considered
1. Put age and sex on `Result`. Simple to classify, but every result repeats personal data and a correction to an entrant must be applied to each result. Rejected.
2. A separate `Entrant` (bib, name, sex, age) that results reference by bib. Chosen: one place for personal data, and `Result` stays about the race outcome.
3. Add OTL as a fifth status in the same union. Chosen: it is treated like DNF, DNS and DSQ (ranked as false, no finish time), and the compiler lists every consumer that must handle it.
4. Give OTL results a finish time. Rejected: the existing rule that only finished results have a time would need an exception.
5. Ties broken silently by bib. Rejected: equal times are equal results.
6. Equal times share a rank and the next rank is skipped (1, 2, 2, 4). Chosen. Display order for equal times still falls back to bib so output is stable.
7. Model untimed courses now by relaxing the finish-time rule. Rejected at the time: it would change the rule that finished results need a time before anything uses it.

## Decision
Entrants are a separate schema, OTL joins the status union, and equal finish times share a rank and skip the next. The relay and the kids' swim exist as course entries only, with no results at the time.

## Consequences
- Good: adding OTL failed the typecheck in five files until each handled it, which shows the exhaustive handling works.
- Good: ranking and classification are pure functions in `packages/router/src/domain`, testable without a server.
- Bad: classification fails with an error when a finisher has no entrant, so the store must keep the two lists consistent.
- Bad: with shared ranks, more than three medals can be awarded in an age group, and more than three plaques overall, when times tie at third place.
- Later, untimed courses: the kids' swim needs a finisher list without times, which the current rule rejects. The likely change is a separate result shape or an explicit status for untimed finishers. Relay results need team results with four legs. Neither is decided or built.

## Links
- [domain-model.md](../domain-model.md), [result statuses](../diagrams/result-statuses.md), [classification flow](../diagrams/classification-flow.md)
- Commits `8a750b7`, `14cb833` (OTL), `167aa90` (entrant), `237eab2` (ranking), `f08e058` (classification)

Superseded in part by [decision 0022](0022-untimed-finisher-list-as-a-separate-type.md), which models the untimed course as a separate finisher list.
