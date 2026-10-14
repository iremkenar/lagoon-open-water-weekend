'use client';

import { Button, TableRegion, cellClasses, headerClasses } from '@lagoon/ui';
import { useSyncExternalStore } from 'react';
import { formatFinishTime } from '../lib/format';
import { liveSocketUrl } from '../lib/live-url';
import { useLiveRace, type RaceStatus } from './useLiveRace';

export interface LiveRaceLabels {
  button: string;
  caption: string;
  note: string;
  rank: string;
  name: string;
  progress: string;
  time: string;
  finished: string;
  connecting: string;
  live: string;
  reconnecting: string;
  done: string;
  expired: string;
  failed: string;
}

export interface LiveRaceProps {
  origin: string;
  labels: LiveRaceLabels;
}

const running: readonly RaceStatus[] = ['connecting', 'live', 'reconnecting'];

const noSubscription = () => () => undefined;
const hasWebSocket = () => typeof WebSocket !== 'undefined';
const onServer = () => false;

export function LiveRace({ origin, labels }: LiveRaceProps) {
  const supported = useSyncExternalStore(noSubscription, hasWebSocket, onServer);
  const { status, board, start } = useLiveRace({
    buildUrl: (resume) => liveSocketUrl(origin, window.location.protocol, resume),
  });
  if (!supported) return null;

  const busy = running.includes(status);
  const finishedCount = board.filter((entry) => entry.finishSeconds !== null).length;
  const finishedText = labels.finished
    .replace('{count}', String(finishedCount))
    .replace('{total}', String(board.length));

  return (
    <div className="space-y-4">
      <p>{labels.note}</p>
      <Button
        onClick={() => {
          if (!busy) start();
        }}
        aria-disabled={busy}
      >
        {labels.button}
      </Button>
      <p role="status">{status === 'idle' ? '' : labels[status]}</p>
      <p aria-live="polite">{board.length > 0 ? finishedText : ''}</p>
      {board.length > 0 && (
        <>
          <TableRegion caption={labels.caption}>
            {() => (
              <>
                <thead>
                  <tr>
                    {[labels.rank, labels.name, labels.progress, labels.time].map((header) => (
                      <th key={header} scope="col" className={headerClasses}>
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {board.map((entry) => (
                    <tr key={entry.bib}>
                      <td className={`${cellClasses} tabular-nums`}>{entry.rank}</td>
                      <th scope="row" className={`${cellClasses} font-normal`}>
                        {entry.name}
                      </th>
                      <td className={`${cellClasses} tabular-nums`}>
                        {Math.round(entry.progress * 100)}%
                      </td>
                      <td className={`${cellClasses} tabular-nums`}>
                        {entry.finishSeconds === null ? '' : formatFinishTime(entry.finishSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
          </TableRegion>
        </>
      )}
    </div>
  );
}
