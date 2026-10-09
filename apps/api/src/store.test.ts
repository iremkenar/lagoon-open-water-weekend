import { resultSchema, resultStatusSchema, sessionSchema } from '@lagoon/router';
import { describe, expect, it } from 'vitest';
import { createStore } from './store';

describe('createStore', () => {
  const store = createStore();

  it('returns sessions that match the shared schema', () => {
    const sessions = store.listSessions();
    expect(sessions.length).toBeGreaterThan(0);
    for (const s of sessions) expect(sessionSchema.safeParse(s).success).toBe(true);
  });

  it('returns results that match the shared schema', () => {
    for (const r of store.listResults()) expect(resultSchema.safeParse(r).success).toBe(true);
  });

  it('covers every result status so every branch can be shown', () => {
    const present = new Set(store.listResults().map((r) => r.status));
    expect([...present].sort()).toEqual([...resultStatusSchema.options].sort());
  });

  it('gives only finished swimmers a finish time', () => {
    for (const r of store.listResults()) {
      expect(r.status === 'finished' ? r.finishSeconds !== null : r.finishSeconds === null).toBe(
        true,
      );
    }
  });
});
