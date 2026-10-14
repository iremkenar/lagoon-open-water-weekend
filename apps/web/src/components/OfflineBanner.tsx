'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { readOnline, subscribeToOnlineStatus } from '../lib/online-status';

const subscribe = (listener: () => void) => subscribeToOnlineStatus(window, listener);
const snapshot = () => readOnline(window.navigator);
const serverSnapshot = () => true;

export function OfflineBanner() {
  const t = useTranslations();
  const online = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return (
    <div role="status">{online ? null : <p className="px-4 py-2">{t('offline.banner')}</p>}</div>
  );
}
