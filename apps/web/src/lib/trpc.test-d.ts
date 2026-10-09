import type { RouterInputs, RouterOutputs } from '@lagoon/router';
import { expectTypeOf, test } from 'vitest';
import type { trpc } from './trpc';

test('client calls take and return the inferred router types', () => {
  expectTypeOf<Parameters<typeof trpc.schedule.list.query>[0]>().toEqualTypeOf<
    RouterInputs['schedule']['list']
  >();
  expectTypeOf<Awaited<ReturnType<typeof trpc.schedule.list.query>>>().toEqualTypeOf<
    RouterOutputs['schedule']['list']
  >();
  expectTypeOf<Parameters<typeof trpc.results.list.query>[0]>().toEqualTypeOf<
    RouterInputs['results']['list']
  >();
  expectTypeOf<Awaited<ReturnType<typeof trpc.results.list.query>>>().toEqualTypeOf<
    RouterOutputs['results']['list']
  >();
});
