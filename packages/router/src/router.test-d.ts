import { expectTypeOf, test } from 'vitest';
import type { Day, Result, Session } from './domain';
import type { RouterInputs, RouterOutputs } from './router';
import type { ResultStatus } from './status';

test('schedule.list input and output are inferred from the router', () => {
  expectTypeOf<RouterInputs['schedule']['list']>().toEqualTypeOf<{ day?: Day | undefined }>();
  expectTypeOf<RouterOutputs['schedule']['list']>().toEqualTypeOf<Session[]>();
});

test('results.list input and output are inferred from the router', () => {
  expectTypeOf<RouterInputs['results']['list']>().toEqualTypeOf<{
    courseId: string;
    status?: ResultStatus | undefined;
  }>();
  expectTypeOf<RouterOutputs['results']['list']>().toEqualTypeOf<Result[]>();
});

test('result status in the output is the typed union', () => {
  expectTypeOf<RouterOutputs['results']['list'][number]['status']>().toEqualTypeOf<
    'finished' | 'DNF' | 'DNS' | 'DSQ' | 'OTL'
  >();
});

test('a session time is a string or null', () => {
  expectTypeOf<RouterOutputs['schedule']['list'][number]['time']>().toEqualTypeOf<string | null>();
});
