import { expectTypeOf, test } from 'vitest';
import { assertNever, matchResultStatus, type ResultStatus } from './status';

type Handlers = Parameters<typeof matchResultStatus<string>>[1];

test('ResultStatus is the four-member union', () => {
  expectTypeOf<ResultStatus>().toEqualTypeOf<'finished' | 'DNF' | 'DNS' | 'DSQ'>();
});

test('the handler object needs exactly one entry per status', () => {
  expectTypeOf<Handlers>().toEqualTypeOf<Record<ResultStatus, () => string>>();
});

test('a handler object missing a status does not compile', () => {
  // @ts-expect-error DSQ is missing
  matchResultStatus('DSQ', { finished: () => 'a', DNF: () => 'b', DNS: () => 'c' });
});

// The real union cannot be changed from a test, so these simulate adding a fifth member
// with the same helpers and the same switch shape used in status.ts.
type WithFifth = ResultStatus | 'WITHDRAWN';

test('a switch written for four statuses stops compiling when a fifth is added', () => {
  function describeStatus(status: WithFifth): string {
    switch (status) {
      case 'finished':
        return 'finished';
      case 'DNF':
      case 'DNS':
      case 'DSQ':
        return 'not ranked';
      default:
        // @ts-expect-error 'WITHDRAWN' is not never, so the switch is no longer exhaustive
        return assertNever(status);
    }
  }
  describeStatus('finished');
});

test('a four-entry handler object no longer satisfies a five-status handler type', () => {
  type FiveHandlers = Record<WithFifth, () => string>;
  expectTypeOf<Handlers>().not.toExtend<FiveHandlers>();
  expectTypeOf<Handlers>().not.toEqualTypeOf<FiveHandlers>();
});
