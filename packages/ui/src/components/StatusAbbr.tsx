import type { ResultStatus } from '@lagoon/router';

export type StatusCode = Exclude<ResultStatus, 'finished'>;

export interface StatusAbbrProps {
  code: StatusCode;
  label: string;
  lang: string;
}

export function StatusAbbr({ code, label, lang }: StatusAbbrProps) {
  return (
    <>
      <abbr title={label} lang={lang === 'en' ? undefined : 'en'}>
        {code}
      </abbr>
      <span className="sr-only"> ({label})</span>
    </>
  );
}
