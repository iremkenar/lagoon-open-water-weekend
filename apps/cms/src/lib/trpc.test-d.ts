import type { RouterInputs, RouterOutputs } from '@lagoon/router';
import { expectTypeOf, test } from 'vitest';
import type { trpc } from './trpc';

// The client is typed from AppRouter alone, so its call signatures must match the
// types inferred from the router. If an app declared its own types, these would not hold.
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
