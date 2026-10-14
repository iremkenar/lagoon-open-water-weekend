import { rankFinishers, type Result } from '../domain';
import { demoCourseId, type BoardEntry } from './protocol';

export const raceSpeed = 60;

function swimmersOf(results: Result[]): Result[] {
  return results.filter(
    (result) =>
      result.courseId === demoCourseId &&
      result.status === 'finished' &&
      result.finishSeconds !== null,
  );
}

export function lastSeq(results: Result[]): number {
  const slowest = Math.max(0, ...swimmersOf(results).map((result) => result.finishSeconds ?? 0));
  return Math.ceil(slowest / raceSpeed);
}

export function boardAt(results: Result[], seq: number): BoardEntry[] {
  const elapsed = seq * raceSpeed;
  const swimmers = swimmersOf(results);
  const home = swimmers.filter((result) => (result.finishSeconds ?? 0) <= elapsed);
  const homeBibs = new Set(home.map((result) => result.bib));

  const finishers: BoardEntry[] = rankFinishers(home).map((finisher) => ({
    bib: finisher.bib,
    name: finisher.name,
    rank: finisher.rank,
    progress: 1,
    finishSeconds: finisher.finishSeconds,
  }));

  const swimming = swimmers
    .filter((result) => !homeBibs.has(result.bib))
    .map((result) => ({
      bib: result.bib,
      name: result.name,
      progress: elapsed / (result.finishSeconds ?? 1),
    }))
    .sort((a, b) => b.progress - a.progress || a.bib - b.bib)
    .map((swimmer, index): BoardEntry => ({
      ...swimmer,
      rank: finishers.length + index + 1,
      finishSeconds: null,
    }));

  return [...finishers, ...swimming];
}
