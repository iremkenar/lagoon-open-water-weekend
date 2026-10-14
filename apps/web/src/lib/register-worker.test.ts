import { describe, expect, it, vi } from 'vitest';
import { registerWorker } from './register-worker';

function browser() {
  return { serviceWorker: { register: vi.fn().mockResolvedValue(undefined) } };
}

describe('registerWorker', () => {
  it('registers the worker for the whole site in production', () => {
    const nav = browser();
    registerWorker('production', nav);
    expect(nav.serviceWorker.register).toHaveBeenCalledWith('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
  });

  it.each(['development', 'test'])('does nothing in %s', (mode) => {
    const nav = browser();
    registerWorker(mode, nav);
    expect(nav.serviceWorker.register).not.toHaveBeenCalled();
  });

  it('does nothing in a browser without service workers', () => {
    expect(() => registerWorker('production', {})).not.toThrow();
  });

  it('ignores a failed registration', async () => {
    const nav = { serviceWorker: { register: vi.fn().mockRejectedValue(new Error('refused')) } };
    expect(() => registerWorker('production', nav)).not.toThrow();
    await Promise.resolve();
  });
});
