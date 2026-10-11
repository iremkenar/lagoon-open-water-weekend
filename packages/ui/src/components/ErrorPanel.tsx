'use client';

import { useEffect, useRef } from 'react';
import { Button } from './Button';

export interface ErrorPanelProps {
  title: string;
  message: string;
  retryLabel: string;
  homeLabel: string;
  homeHref: string;
  onRetry: () => void;
  lang?: string;
  reference?: string;
}

export function ErrorPanel({
  title,
  message,
  retryLabel,
  homeLabel,
  homeHref,
  onRetry,
  lang,
  reference,
}: ErrorPanelProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div lang={lang} className="mx-auto max-w-5xl space-y-4 px-4 py-12">
      <h1 ref={headingRef} tabIndex={-1} className="text-display font-bold uppercase">
        {title}
      </h1>
      <p role="alert" className="max-w-prose text-lg">
        {message}
      </p>
      {reference ? <p className="text-fg-muted">{reference}</p> : null}
      <div className="flex flex-wrap gap-4">
        <Button onClick={onRetry}>{retryLabel}</Button>
        <a
          href={homeHref}
          className="bg-surface text-fg border-border-strong inline-flex min-h-(--lg-space-touch) items-center justify-center rounded-(--lg-radius) border-2 px-5 py-2 font-bold underline"
        >
          {homeLabel}
        </a>
      </div>
    </div>
  );
}
