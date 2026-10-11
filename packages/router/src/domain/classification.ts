import { ageGroupFor } from './age-groups';
import type { Entrant } from './entrants';
import { rankFinishers, type RankedFinisher } from './ranking';
import type { Result } from './schemas';

export interface Standing extends RankedFinisher {
  ageGroup: string;
  ageGroupRank: number;
  medal: boolean;
  plaque: boolean;
}

const medalPlaces = 3;
const plaquePlaces = 3;

function groupByAgeGroup(
  finishers: Array<RankedFinisher & { ageGroup: string }>,
): Map<string, Array<RankedFinisher & { ageGroup: string }>> {
  const groups = new Map<string, Array<RankedFinisher & { ageGroup: string }>>();
  for (const finisher of finishers) {
    groups.set(finisher.ageGroup, [...(groups.get(finisher.ageGroup) ?? []), finisher]);
  }
  return groups;
}

function ageGroupRanks(group: RankedFinisher[]): Map<number, number> {
  const ranks = new Map<number, number>();
  for (const finisher of group) {
    const firstWithSameTime = group.findIndex((f) => f.finishSeconds === finisher.finishSeconds);
    ranks.set(finisher.bib, firstWithSameTime + 1);
  }
  return ranks;
}

function assertUniqueBibs(items: Array<{ bib: number }>, kind: string): void {
  const seen = new Set<number>();
  for (const { bib } of items) {
    if (seen.has(bib)) throw new Error(`Duplicate ${kind} bib ${bib}`);
    seen.add(bib);
  }
}

export function classifyStandings(entrants: Entrant[], results: Result[]): Standing[] {
  assertUniqueBibs(entrants, 'entrant');
  assertUniqueBibs(results, 'result');
  const entrantByBib = new Map(entrants.map((e) => [e.bib, e]));
  const ranked = rankFinishers(results).map((finisher) => {
    const entrant = entrantByBib.get(finisher.bib);
    if (!entrant) throw new Error(`No entrant with bib ${finisher.bib}`);
    return { ...finisher, ageGroup: ageGroupFor(entrant.age, entrant.sex) };
  });

  const rankInGroup = new Map<number, number>();
  for (const group of groupByAgeGroup(ranked).values()) {
    for (const [bib, rank] of ageGroupRanks(group)) rankInGroup.set(bib, rank);
  }

  return ranked.map((finisher) => {
    const ageGroupRank = rankInGroup.get(finisher.bib) as number;
    return {
      ...finisher,
      ageGroupRank,
      medal: ageGroupRank <= medalPlaces,
      plaque: finisher.rank <= plaquePlaces,
    };
  });
}
