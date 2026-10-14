import { TRPCClientError } from '@trpc/client';

export type Refusal = 'unauthorized' | 'forbidden';

export function refusalOf(error: unknown): Refusal | null {
  if (!(error instanceof TRPCClientError)) return null;
  if (error.data?.code === 'UNAUTHORIZED') return 'unauthorized';
  if (error.data?.code === 'FORBIDDEN') return 'forbidden';
  return null;
}
