import { describe, expect, it } from 'vitest';
import { classifyIncoming, parseResume, seqsAfter } from './resume';

describe('parseResume', () => {
  it('treats a query with no run and no after as a fresh start', () => {
    expect(parseResume('')).toEqual({ kind: 'fresh' });
  });

  it('reads a run and the last sequence number received', () => {
    expect(parseResume('?run=abcDEF123456&after=7')).toEqual({
      kind: 'resume',
      runId: 'abcDEF123456',
      after: 7,
    });
  });

  it('accepts after=0', () => {
    expect(parseResume('?run=abcDEF123456&after=0')).toEqual({
      kind: 'resume',
      runId: 'abcDEF123456',
      after: 0,
    });
  });

  it.each([
    ['a run without after', '?run=abcDEF123456'],
    ['an after without a run', '?after=3'],
    ['a negative after', '?run=abcDEF123456&after=-1'],
    ['a fractional after', '?run=abcDEF123456&after=1.5'],
    ['a text after', '?run=abcDEF123456&after=soon'],
    ['an empty after', '?run=abcDEF123456&after='],
    ['an oversized after', '?run=abcDEF123456&after=99999999'],
    ['a short run', '?run=abc&after=1'],
    ['a run with other characters', '?run=abc%20def%2Fghi&after=1'],
    ['a repeated run', '?run=abcDEF123456&run=abcDEF123457&after=1'],
  ])('marks %s as invalid', (_name, query) => {
    expect(parseResume(query)).toEqual({ kind: 'invalid' });
  });
});

describe('seqsAfter', () => {
  it('lists every sequence number after the last one received up to the current one', () => {
    expect(seqsAfter(2, 5)).toEqual([3, 4, 5]);
  });

  it('is empty when the client is up to date', () => {
    expect(seqsAfter(5, 5)).toEqual([]);
  });

  it('starts from zero when nothing was received', () => {
    expect(seqsAfter(null, 2)).toEqual([0, 1, 2]);
  });

  it('is null when the client claims to be ahead of the server', () => {
    expect(seqsAfter(6, 5)).toBeNull();
  });
});

describe('classifyIncoming', () => {
  it('accepts zero as the first message', () => {
    expect(classifyIncoming(null, 0)).toBe('next');
  });

  it('accepts the following number', () => {
    expect(classifyIncoming(4, 5)).toBe('next');
  });

  it('reports a repeat or an older number as a duplicate', () => {
    expect(classifyIncoming(4, 4)).toBe('duplicate');
    expect(classifyIncoming(4, 2)).toBe('duplicate');
  });

  it('reports a skipped number as a gap', () => {
    expect(classifyIncoming(4, 6)).toBe('gap');
    expect(classifyIncoming(null, 3)).toBe('gap');
  });
});
