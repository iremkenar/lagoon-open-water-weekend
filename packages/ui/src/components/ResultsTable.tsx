import type { ReactNode } from 'react';
import { Badge } from './Badge';
import { cellClasses, headerClasses, TableRegion } from './TableRegion';
import type { ResultStatus } from '@lagoon/router';
import { StatusAbbr, type StatusCode } from './StatusAbbr';

export type { StatusCode };

export interface ResultsTableRow {
  id: string;
  rank: number | null;
  bib: number;
  name: string;
  ageGroup: string;
  status: ResultStatus;
  time: string | null;
  timeBehind: string | null;
  medal: boolean;
  plaque: boolean;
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
  awardLabels: { medal: string; plaque: string };
  emptyLabel: string;
  rows: readonly ResultsTableRow[];
}

export function ResultsTable({
  lang,
  caption,
  headers,
  statusLabels,
  awardLabels,
  emptyLabel,
  rows,
}: ResultsTableProps) {
  const empty = (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{emptyLabel}</span>
    </>
  );
  const code = (status: StatusCode): ReactNode => (
    <StatusAbbr code={status} label={statusLabels[status]} lang={lang} />
  );

  const timeCell: { [K in ResultStatus]: (row: ResultsTableRow) => ReactNode } = {
    finished: (row) => row.time ?? empty,
    DNF: () => code('DNF'),
    DNS: () => code('DNS'),
    DSQ: () => code('DSQ'),
    OTL: () => code('OTL'),
  };

  return (
    <TableRegion caption={caption}>
      {() => (
        <>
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
                  {row.plaque || row.medal ? (
                    <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
                      {row.plaque ? <Badge tone="accent">{awardLabels.plaque}</Badge> : null}
                      {row.medal ? <Badge>{awardLabels.medal}</Badge> : null}
                    </span>
                  ) : null}
                </th>
                <td className={cellClasses}>{row.ageGroup}</td>
                <td className={`${cellClasses} tabular-nums`}>{timeCell[row.status](row)}</td>
                <td className={`${cellClasses} tabular-nums`}>
                  {row.status === 'finished' ? (row.timeBehind ?? empty) : empty}
                </td>
              </tr>
            ))}
          </tbody>
        </>
      )}
    </TableRegion>
  );
}
