import { describe, expect, it } from 'vitest';
import { resultSchema, sessionSchema } from './schemas';

const base = { bib: 1, name: 'Test One', courseId: 'c1' };

describe('resultSchema finish time rule', () => {
  it('accepts a finished result with a finish time', () => {
    expect(
      resultSchema.safeParse({ ...base, status: 'finished', finishSeconds: 1800 }).success,
    ).toBe(true);
  });

  it('rejects a finished result without a finish time', () => {
    const parsed = resultSchema.safeParse({ ...base, status: 'finished', finishSeconds: null });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path).toEqual(['finishSeconds']);
  });

  it.each(['DNF', 'DNS', 'DSQ', 'OTL'] as const)('accepts %s without a finish time', (status) => {
    expect(resultSchema.safeParse({ ...base, status, finishSeconds: null }).success).toBe(true);
  });

  it.each(['DNF', 'DNS', 'DSQ', 'OTL'] as const)('rejects %s with a finish time', (status) => {
    expect(resultSchema.safeParse({ ...base, status, finishSeconds: 1800 }).success).toBe(false);
  });
});

describe('sessionSchema', () => {
  const session = {
    id: 'x1',
    day: 'saturday',
    time: '08:30',
    title: { tr: 'Yüzme', en: 'Swim' },
    location: { tr: 'Plaj', en: 'Beach' },
    courseId: 'c1',
  };

  it('accepts a session with text in both languages and a course', () => {
    expect(sessionSchema.safeParse(session).success).toBe(true);
  });

  it('accepts a session without a course', () => {
    expect(sessionSchema.safeParse({ ...session, courseId: null }).success).toBe(true);
  });

  it.each(['24:00', '12:60', '25:61', '99:99', '8:30'])('rejects the time "%s"', (time) => {
    expect(sessionSchema.safeParse({ ...session, time }).success).toBe(false);
  });

  it.each(['00:00', '08:30', '23:59'])('accepts the time "%s"', (time) => {
    expect(sessionSchema.safeParse({ ...session, time }).success).toBe(true);
  });

  it.each(['title', 'location'] as const)('requires %s in both languages', (field) => {
    expect(sessionSchema.safeParse({ ...session, [field]: { en: 'Only English' } }).success).toBe(
      false,
    );
  });
});
