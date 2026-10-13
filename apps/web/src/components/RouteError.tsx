'use client';

import { ErrorPanel } from '@lagoon/ui';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { useIndexing } from './IndexingState';

export interface RouteErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export function RouteError({ error, retry }: RouteErrorProps) {
  const t = useTranslations();
  const locale = useLocale();
  const indexing = useIndexing();

  const retried = useRef(false);
  useEffect(
    () => () => {
      if (retried.current) document.getElementById('main-content')?.focus();
    },
    [],
  );

  const retryAndFocus = () => {
    retried.current = true;
    retry();
  };

  return (
    <>
      {indexing ? <meta name="robots" content="noindex" /> : null}
      <ErrorPanel
        lang={locale}
        title={t('error.title')}
        message={t('error.message')}
        retryLabel={t('error.retry')}
        homeLabel={t('error.home')}
        homeHref={`/${locale}`}
        onRetry={retryAndFocus}
        {...(error.digest ? { reference: t('error.reference', { code: error.digest }) } : {})}
      />
    </>
  );
}
