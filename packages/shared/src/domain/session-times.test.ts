import { describe, expect, it } from 'vitest';
import type { EventInfo } from './event';
import { assertSessionsFitEvent } from './session-times';
import type { Session } from './schemas';

const text = { tr: 'Deneme', en: 'Test' };

const istanbul: EventInfo = {
  name: 'Test weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
};

const berlinSpring: EventInfo = {
  ...istanbul,
  timeZone: 'Europe/Berlin',
  days: { friday: '2027-03-26', saturday: '2027-03-27', sunday: '2027-03-28' },
};

const berlinAutumn: EventInfo = {
  ...istanbul,
  timeZone: 'Europe/Berlin',
  days: { friday: '2027-10-29', saturday: '2027-10-30', sunday: '2027-10-31' },
};

function session(id: string, day: Session['day'], time: string | null): Session {
  return { id, day, time, title: text, location: text, courseId: null };
}

describe('assertSessionsFitEvent', () => {
  it('accepts timed and untimed sessions that exist in the zone', () => {
    expect(() =>
      assertSessionsFitEvent(istanbul, [
        session('a', 'saturday', '08:30'),
        session('b', 'friday', null),
      ]),
    ).not.toThrow();
  });

  it('names a session whose time does not exist because the clocks move forward', () => {
    expect(() =>
      assertSessionsFitEvent(berlinSpring, [session('sun-early', 'sunday', '02:30')]),
    ).toThrow('Session sun-early: 2027-03-28 02:30 does not exist in Europe/Berlin');
  });

  it('names a session whose time happens twice because the clocks move back', () => {
    expect(() =>
      assertSessionsFitEvent(berlinAutumn, [session('sun-early', 'sunday', '02:30')]),
    ).toThrow('Session sun-early: 2027-10-31 02:30 is ambiguous in Europe/Berlin');
  });

  it('names a session whose time is not a valid HH:mm', () => {
    expect(() => assertSessionsFitEvent(istanbul, [session('late', 'saturday', '25:61')])).toThrow(
      'Session late: "25:61" is not a time between 00:00 and 23:59',
    );
  });

  it('reports every problem in one message', () => {
    let message = '';
    try {
      assertSessionsFitEvent(berlinSpring, [
        session('one', 'sunday', '02:10'),
        session('ok', 'sunday', '09:00'),
        session('two', 'sunday', '02:50'),
      ]);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('Session one');
    expect(message).toContain('Session two');
    expect(message).not.toContain('Session ok');
  });
});
