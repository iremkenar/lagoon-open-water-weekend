'use client';

import { useEffect } from 'react';
import { registerWorker } from '../lib/register-worker';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    registerWorker(process.env.NODE_ENV, navigator);
  }, []);
  return null;
}
