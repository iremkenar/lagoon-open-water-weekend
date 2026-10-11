import { expectTypeOf, test } from 'vitest';
import type { CourseStatus, CourseView, Day, LocalizedText, Result, Session } from './domain';
import type { RouterInputs, RouterOutputs } from './router';
import type { ResultStatus } from './status';

test('schedule.list input and output are inferred from the router', () => {
  expectTypeOf<RouterInputs['schedule']['list']>().toEqualTypeOf<{ day?: Day | undefined }>();
  expectTypeOf<RouterOutputs['schedule']['list'][number]>().toExtend<Session>();
  expectTypeOf<RouterOutputs['schedule']['list'][number]['startsAt']>().toEqualTypeOf<
    string | null
  >();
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

test('course text is typed in both languages', () => {
  expectTypeOf<RouterOutputs['courses']['byId']['title']>().toEqualTypeOf<LocalizedText>();
  expectTypeOf<LocalizedText>().toEqualTypeOf<{ tr: string; en: string }>();
});

test('course status is the typed union or null', () => {
  expectTypeOf<
    RouterOutputs['courses']['list'][number]['status']
  >().toEqualTypeOf<CourseStatus | null>();
  expectTypeOf<CourseStatus>().toEqualTypeOf<'upcoming' | 'in-progress' | 'finished'>();
  expectTypeOf<RouterOutputs['courses']['byId']>().toEqualTypeOf<CourseView>();
});

test('the course lookup takes a course id and the event takes no input', () => {
  expectTypeOf<RouterInputs['courses']['byId']>().toEqualTypeOf<{ courseId: string }>();
  expectTypeOf<RouterOutputs['event']['get']['raceWeekend']>().toEqualTypeOf<{
    first: string;
    last: string;
  }>();
});
