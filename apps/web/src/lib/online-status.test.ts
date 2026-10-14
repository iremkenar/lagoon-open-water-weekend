import { describe, expect, it, vi } from 'vitest';
import { readOnline, subscribeToOnlineStatus } from './online-status';

describe('online status', () => {
  it('reads the browser flag', () => {
    expect(readOnline({ onLine: true })).toBe(true);
    expect(readOnline({ onLine: false })).toBe(false);
  });

  it('tells the listener when the connection is lost and when it returns', () => {
    const target = new EventTarget();
    const listener = vi.fn();
    subscribeToOnlineStatus(target, listener);

    target.dispatchEvent(new Event('offline'));
    target.dispatchEvent(new Event('online'));

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('stops telling the listener after unsubscribing', () => {
    const target = new EventTarget();
    const listener = vi.fn();
    const unsubscribe = subscribeToOnlineStatus(target, listener);

    unsubscribe();
    target.dispatchEvent(new Event('offline'));
    target.dispatchEvent(new Event('online'));

    expect(listener).not.toHaveBeenCalled();
  });
});
