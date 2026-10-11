'use client';

import { LanguageSwitch } from '@lagoon/ui';
import { usePathname } from 'next/navigation';
import { locales } from '../i18n/locales';

export interface PathLanguageSwitchProps {
  label: string;
  current: string;
  languages: readonly { code: string; label: string }[];
}

const localePrefix = new RegExp(`^/(?:${locales.join('|')})(/.*)?$`);

function pathInLanguage(pathname: string, code: string): string {
  const match = localePrefix.exec(pathname);
  return `/${code}${match?.[1] ?? ''}`;
}

export function PathLanguageSwitch({ label, current, languages }: PathLanguageSwitchProps) {
  const pathname = usePathname();
  return (
    <LanguageSwitch
      label={label}
      current={current}
      languages={languages.map((language) => ({
        ...language,
        href: pathInLanguage(pathname, language.code),
      }))}
    />
  );
}
