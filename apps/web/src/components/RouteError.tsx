'use client';

import { ErrorPanel } from '@lagoon/ui';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { startTransition, useEffect } from 'react';

export interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export function RouteError({ error, reset }: RouteErrorProps) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  useEffect(
    () => () => {
      document.getElementById('main-content')?.focus();
    },
    [],
  );

  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <ErrorPanel
      lang={locale}
      title={t('error.title')}
      message={t('error.message')}
      retryLabel={t('error.retry')}
      homeLabel={t('error.home')}
      homeHref={`/${locale}`}
      onRetry={retry}
      {...(error.digest ? { reference: t('error.reference', { code: error.digest }) } : {})}
    />
  );
}
