export interface RateLimiter {
  take(key: string): { allowed: true } | { allowed: false; retryAfterSeconds: number };
  size(): number;
}

export const clientAddressHeader = 'x-client-address';

export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  now: () => number;
}): RateLimiter {
  const { limit, windowMs, now } = options;
  const windows = new Map<string, { startedAt: number; count: number }>();

  let nextSweepAt = 0;

  function forgetOver(current: number): void {
    if (current < nextSweepAt) return;
    nextSweepAt = current + windowMs;
    for (const [key, window] of windows) {
      if (current - window.startedAt >= windowMs) windows.delete(key);
    }
  }

  return {
    take(key) {
      const current = now();
      forgetOver(current);
      const known = windows.get(key);
      const window =
        known !== undefined && current - known.startedAt < windowMs
          ? known
          : { startedAt: current, count: 0 };
      windows.set(key, window);
      if (window.count >= limit) {
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil((window.startedAt + windowMs - current) / 1000),
        };
      }
      window.count += 1;
      return { allowed: true };
    },
    size: () => windows.size,
  };
}

interface KeyRequest {
  headers: Record<string, string | string[] | undefined>;
  socket: { remoteAddress?: string | undefined };
}

export function clientKey(request: KeyRequest, trustProxy: boolean): string {
  const forwarded = request.headers[clientAddressHeader];
  if (trustProxy && typeof forwarded === 'string' && forwarded !== '') return forwarded;
  return request.socket.remoteAddress ?? 'unknown';
}
