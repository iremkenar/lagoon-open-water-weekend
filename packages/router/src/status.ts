import { z } from 'zod';

export const resultStatusSchema = z.enum(['finished', 'DNF', 'DNS', 'DSQ', 'OTL']);
export type ResultStatus = z.infer<typeof resultStatusSchema>;

export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

export function matchResultStatus<T>(
  status: ResultStatus,
  handlers: { [K in ResultStatus]: () => T },
): T {
  return handlers[status]();
}

export function isRanked(status: ResultStatus): boolean {
  switch (status) {
    case 'finished':
      return true;
    case 'DNF':
    case 'DNS':
    case 'DSQ':
    case 'OTL':
      return false;
    default:
      return assertNever(status);
  }
}
