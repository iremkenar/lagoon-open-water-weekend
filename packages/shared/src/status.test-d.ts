import { expectTypeOf, test } from 'vitest';
import { assertNever, matchResultStatus, type ResultStatus } from './status';

type Handlers = Parameters<typeof matchResultStatus<string>>[1];

test('ResultStatus is the five-member union', () => {
  expectTypeOf<ResultStatus>().toEqualTypeOf<'finished' | 'DNF' | 'DNS' | 'DSQ' | 'OTL'>();
});

test('the handler object needs exactly one entry per status', () => {
  expectTypeOf<Handlers>().toEqualTypeOf<Record<ResultStatus, () => string>>();
});

test('a handler object missing a status does not compile', () => {
  // @ts-expect-error OTL is missing
  matchResultStatus('OTL', {
    finished: () => 'a',
    DNF: () => 'b',
    DNS: () => 'c',
    DSQ: () => 'd',
  });
});

type WithFifth = ResultStatus | 'WITHDRAWN';

test('a switch written for five statuses stops compiling when a sixth is added', () => {
  function describeStatus(status: WithFifth): string {
    switch (status) {
      case 'finished':
        return 'finished';
      case 'DNF':
      case 'DNS':
      case 'DSQ':
      case 'OTL':
        return 'not ranked';
      default:
        // @ts-expect-error 'WITHDRAWN' is not never, so the switch is no longer exhaustive
        return assertNever(status);
    }
  }
  describeStatus('finished');
});

test('a five-entry handler object no longer satisfies a six-status handler type', () => {
  type SixHandlers = Record<WithFifth, () => string>;
  expectTypeOf<Handlers>().not.toExtend<SixHandlers>();
  expectTypeOf<Handlers>().not.toEqualTypeOf<SixHandlers>();
});
