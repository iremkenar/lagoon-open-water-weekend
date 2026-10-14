interface WorkerHost {
  serviceWorker?: { register: (url: string, options: RegistrationOptions) => Promise<unknown> };
}

export function registerWorker(mode: string | undefined, host: WorkerHost): void {
  if (mode !== 'production' || !host.serviceWorker) return;
  host.serviceWorker
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .catch(() => undefined);
}
