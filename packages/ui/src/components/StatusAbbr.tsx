import type { ResultStatus } from '@lagoon/shared';

export type StatusCode = Exclude<ResultStatus, 'finished'>;

export interface StatusAbbrProps {
  code: StatusCode;
  label: string;
}

export function StatusAbbr({ code, label }: StatusAbbrProps) {
  return (
    <>
      <abbr title={label} aria-hidden="true">
        {code}
      </abbr>
      <span className="sr-only">{label}</span>
    </>
  );
}
