import { z } from 'zod';

export const resultStatusSchema = z.enum(['finished', 'DNF', 'DNS', 'DSQ']);
export type ResultStatus = z.infer<typeof resultStatusSchema>;

// Used in the default branch of a switch over a union. If a new member is added and
// not handled, the argument is no longer `never` and the build fails.
export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

// Exhaustive by construction: the handlers object must have a key for every status,
// so adding a status to the union is a compile error until it is handled here.
export function matchResultStatus<T>(
  status: ResultStatus,
  handlers: { [K in ResultStatus]: () => T },
): T {
  return handlers[status]();
}

// Only finished swimmers have a rank. DNF, DNS and DSQ are listed without one.
export function isRanked(status: ResultStatus): boolean {
  switch (status) {
    case 'finished':
      return true;
    case 'DNF':
    case 'DNS':
    case 'DSQ':
      return false;
    default:
      return assertNever(status);
  }
}
