import { assertNever, type ResultStatus } from '../status';
import type { Result } from './schemas';

export interface NonFinisher {
  bib: number;
  name: string;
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

function nonFinisherOf(result: Result): NonFinisher[] {
  return result.status === 'finished'
    ? []
    : [{ bib: result.bib, name: result.name, status: result.status }];
}

export function orderNonFinishers(results: Result[]): NonFinisher[] {
  return results
    .flatMap(nonFinisherOf)
    .sort((a, b) => statusPriority(a.status) - statusPriority(b.status) || a.bib - b.bib);
}
