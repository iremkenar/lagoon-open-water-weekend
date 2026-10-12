import { z } from 'zod';
import { ageGroupFor } from './age-groups';
import type { Entrant } from './entrants';

export const untimedFinisherSchema = z.object({
  bib: z.number().int().positive(),
  courseId: z.string().min(1),
});
export type UntimedFinisher = z.infer<typeof untimedFinisherSchema>;

export interface FinisherListEntry {
  bib: number;
  name: string;
  ageGroup: string;
}

export function listUntimedFinishers(
  entrants: Entrant[],
  finishers: UntimedFinisher[],
  courseId: string,
): FinisherListEntry[] {
  const entrantByBib = new Map(entrants.map((e) => [e.bib, e]));
  const bibs = new Set(finishers.filter((f) => f.courseId === courseId).map((f) => f.bib));
  return [...bibs]
    .map((bib) => {
      const entrant = entrantByBib.get(bib);
      if (!entrant) throw new Error(`No entrant with bib ${bib}`);
      return { bib, name: entrant.name, ageGroup: ageGroupFor(entrant.age, entrant.sex) };
    })
    .sort((a, b) => a.bib - b.bib);
}
