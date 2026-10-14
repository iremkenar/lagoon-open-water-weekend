export function readOnline(navigatorLike: { onLine: boolean }): boolean {
  return navigatorLike.onLine;
}

export function subscribeToOnlineStatus(target: EventTarget, listener: () => void): () => void {
  target.addEventListener('online', listener);
  target.addEventListener('offline', listener);
  return () => {
    target.removeEventListener('online', listener);
    target.removeEventListener('offline', listener);
  };
}
