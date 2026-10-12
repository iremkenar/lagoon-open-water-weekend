import { cellClasses, headerClasses, TableRegion } from './TableRegion';

export interface EntrantTableRow {
  bib: number;
  name: string;
  ageGroup: string;
}

export interface EntrantTableProps {
  caption: string;
  headers: { bib: string; name: string; ageGroup: string };
  emptyMessage: string;
  rows: readonly EntrantTableRow[];
}

export function EntrantTable({ caption, headers, emptyMessage, rows }: EntrantTableProps) {
  if (rows.length === 0) return <p>{emptyMessage}</p>;
  return (
    <TableRegion caption={caption}>
      {() => (
        <>
          <thead>
            <tr>
              <th scope="col" className={headerClasses}>
                {headers.bib}
              </th>
              <th scope="col" className={headerClasses}>
                {headers.name}
              </th>
              <th scope="col" className={headerClasses}>
                {headers.ageGroup}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.bib}>
                <td className={`${cellClasses} tabular-nums`}>{row.bib}</td>
                <th scope="row" className={`${cellClasses} font-normal`}>
                  {row.name}
                </th>
                <td className={cellClasses}>{row.ageGroup}</td>
              </tr>
            ))}
          </tbody>
        </>
      )}
    </TableRegion>
  );
}
