import { useId, type ReactNode } from 'react';
import type { ResultStatus } from '@lagoon/router';

export type StatusCode = Exclude<ResultStatus, 'finished'>;

export interface ResultsTableRow {
  id: string;
  rank: number | null;
  bib: number;
  name: string;
  ageGroup: string;
  status: ResultStatus;
  time: string | null;
  timeBehind: string | null;
}

export interface ResultsTableProps {
  lang: string;
  caption: string;
  headers: {
    rank: string;
    bib: string;
    name: string;
    ageGroup: string;
    time: string;
    timeBehind: string;
  };
  statusLabels: Record<StatusCode, string>;
  emptyLabel: string;
  rows: readonly ResultsTableRow[];
}

const headerClasses =
  'sticky top-0 bg-surface-subtle px-3 py-2 text-left font-bold border-b-2 border-border-strong';
const cellClasses = 'px-3 py-2 border-b border-border-strong';

export function ResultsTable({
  lang,
  caption,
  headers,
  statusLabels,
  emptyLabel,
  rows,
}: ResultsTableProps) {
  const captionId = useId();
  const empty = (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{emptyLabel}</span>
    </>
  );
  const code = (status: StatusCode): ReactNode => (
    <>
      <abbr title={statusLabels[status]} lang={lang === 'en' ? undefined : 'en'}>
        {status}
      </abbr>
      <span className="sr-only"> ({statusLabels[status]})</span>
    </>
  );

  const timeCell: { [K in ResultStatus]: (row: ResultsTableRow) => ReactNode } = {
    finished: (row) => row.time ?? empty,
    DNF: () => code('DNF'),
    DNS: () => code('DNS'),
    DSQ: () => code('DSQ'),
    OTL: () => code('OTL'),
  };

  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="border-border-strong relative max-h-[70vh] overflow-auto rounded-(--lg-radius) border"
    >
      <table className="w-full border-separate border-spacing-0 text-left [&>tbody>tr:last-child>*]:border-b-0">
        <caption id={captionId} className="px-3 py-2 text-left font-bold">
          {caption}
        </caption>
        <thead>
          <tr>
            <th scope="col" className={headerClasses}>
              {headers.rank}
            </th>
            <th scope="col" className={headerClasses}>
              {headers.bib}
            </th>
            <th scope="col" className={headerClasses}>
              {headers.name}
            </th>
            <th scope="col" className={headerClasses}>
              {headers.ageGroup}
            </th>
            <th scope="col" className={headerClasses}>
              {headers.time}
            </th>
            <th scope="col" className={headerClasses}>
              {headers.timeBehind}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={`${cellClasses} tabular-nums`}>{row.rank ?? empty}</td>
              <td className={`${cellClasses} tabular-nums`}>{row.bib}</td>
              <th scope="row" className={`${cellClasses} font-normal`}>
                {row.name}
              </th>
              <td className={cellClasses}>{row.ageGroup}</td>
              <td className={`${cellClasses} tabular-nums`}>{timeCell[row.status](row)}</td>
              <td className={`${cellClasses} tabular-nums`}>
                {row.status === 'finished' ? (row.timeBehind ?? empty) : empty}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
