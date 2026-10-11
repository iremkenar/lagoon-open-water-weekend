import type { Result } from './schemas';

export interface RankedFinisher {
  bib: number;
  name: string;
  finishSeconds: number;
  rank: number;
  secondsBehind: number;
}

interface Finisher {
  bib: number;
  name: string;
  finishSeconds: number;
}

function finisherOf(result: Result): Finisher[] {
  return result.status === 'finished' && result.finishSeconds !== null
    ? [{ bib: result.bib, name: result.name, finishSeconds: result.finishSeconds }]
    : [];
}

export function rankFinishers(results: Result[]): RankedFinisher[] {
  const sorted = results
    .flatMap(finisherOf)
    .sort((a, b) => a.finishSeconds - b.finishSeconds || a.bib - b.bib);
  const winnerSeconds = sorted[0]?.finishSeconds ?? 0;
  return sorted.map((finisher) => {
    const firstWithSameTime = sorted.findIndex((f) => f.finishSeconds === finisher.finishSeconds);
    return {
      ...finisher,
      rank: firstWithSameTime + 1,
      secondsBehind: finisher.finishSeconds - winnerSeconds,
    };
  });
}
