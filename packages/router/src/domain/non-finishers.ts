import { ageGroupFor } from './age-groups';
import type { Entrant } from './entrants';
import { assertNever, type ResultStatus } from '../status';
import type { Result } from './schemas';

export interface NonFinisher {
  bib: number;
  name: string;
  ageGroup: string;
  status: Exclude<ResultStatus, 'finished'>;
}

function statusPriority(status: ResultStatus): number {
  switch (status) {
    case 'finished':
      return 0;
    case 'DNF':
      return 1;
    case 'OTL':
      return 2;
    case 'DSQ':
      return 3;
    case 'DNS':
      return 4;
    default:
      return assertNever(status);
  }
}

function nonFinisherOf(result: Result, entrantByBib: Map<number, Entrant>): NonFinisher[] {
  if (result.status === 'finished') return [];
  const entrant = entrantByBib.get(result.bib);
  if (!entrant) throw new Error(`No entrant with bib ${result.bib}`);
  return [
    {
      bib: result.bib,
      name: result.name,
      ageGroup: ageGroupFor(entrant.age, entrant.sex),
      status: result.status,
    },
  ];
}

export function orderNonFinishers(entrants: Entrant[], results: Result[]): NonFinisher[] {
  const entrantByBib = new Map(entrants.map((e) => [e.bib, e]));
  return results
    .flatMap((result) => nonFinisherOf(result, entrantByBib))
    .sort((a, b) => statusPriority(a.status) - statusPriority(b.status) || a.bib - b.bib);
}
