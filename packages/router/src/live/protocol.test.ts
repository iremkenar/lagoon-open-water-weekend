import { describe, expect, it } from 'vitest';
import { expiredCloseCode, liveMessageSchema, parseLiveMessage } from './protocol';

const entry = { bib: 104, name: 'Test Swimmer', rank: 1, progress: 0.5, finishSeconds: null };

describe('parseLiveMessage', () => {
  it('reads a hello message', () => {
    expect(parseLiveMessage('{"type":"hello","runId":"run-abc12345"}')).toEqual({
      type: 'hello',
      runId: 'run-abc12345',
    });
  });

  it('reads an update with a board', () => {
    const text = JSON.stringify({ type: 'update', seq: 3, board: [entry] });
    expect(parseLiveMessage(text)).toEqual({ type: 'update', seq: 3, board: [entry] });
  });

  it('reads done and expired messages', () => {
    expect(parseLiveMessage('{"type":"done","seq":42}')).toEqual({ type: 'done', seq: 42 });
    expect(parseLiveMessage('{"type":"expired"}')).toEqual({ type: 'expired' });
  });

  it('refuses text that is not JSON', () => {
    expect(parseLiveMessage('not json')).toBeNull();
  });

  it('refuses an unknown type', () => {
    expect(parseLiveMessage('{"type":"publish","seq":1}')).toBeNull();
  });

  it('refuses a negative or fractional sequence number', () => {
    expect(parseLiveMessage('{"type":"done","seq":-1}')).toBeNull();
    expect(parseLiveMessage('{"type":"done","seq":1.5}')).toBeNull();
  });

  it('refuses progress outside 0 to 1', () => {
    const text = JSON.stringify({
      type: 'update',
      seq: 0,
      board: [{ ...entry, progress: 1.2 }],
    });
    expect(parseLiveMessage(text)).toBeNull();
  });

  it('refuses a board entry without a rank', () => {
    const withoutRank = { bib: 104, name: 'Test Swimmer', progress: 0.5, finishSeconds: null };
    const text = JSON.stringify({ type: 'update', seq: 0, board: [withoutRank] });
    expect(parseLiveMessage(text)).toBeNull();
  });
});

describe('liveMessageSchema', () => {
  it('accepts a finished swimmer with a finish time', () => {
    const finished = { ...entry, progress: 1, finishSeconds: 1450 };
    expect(liveMessageSchema.safeParse({ type: 'update', seq: 1, board: [finished] }).success).toBe(
      true,
    );
  });
});

describe('expiredCloseCode', () => {
  it('is in the range the protocol reserves for applications', () => {
    expect(expiredCloseCode).toBeGreaterThanOrEqual(4000);
    expect(expiredCloseCode).toBeLessThanOrEqual(4999);
  });
});
