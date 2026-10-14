'use client';

import type { Result } from '@lagoon/router';
import { Button } from '@lagoon/ui';
import { useMutation } from '@tanstack/react-query';
import { useId } from 'react';
import { copy } from '../copy';
import { selectResultRowsForCourse, type EditorRow } from '../state/selectors';
import { editorStore, useEditorStore } from '../state/use-editor-store';
import { cellClasses, fieldClasses, headerClasses } from './classes';
import { useOperatorToken } from './EditorProviders';
import { useTRPC } from './trpc-react';
import { isUnauthorized } from './unauthorized';

const headers = copy.editor.results.headers;
const statuses = Object.keys(copy.editor.status) as Result['status'][];

function ResultRow({ row }: { row: EditorRow<Result> }) {
  const trpc = useTRPC();
  const { reject } = useOperatorToken();
  const { dispatch } = editorStore.getState();
  const save = useMutation(
    trpc.editor.updateResult.mutationOptions({
      onSuccess: (saved) => dispatch({ type: 'saved', entity: 'result', row: saved }),
      onError: (error) => {
        if (isUnauthorized(error)) reject();
      },
    }),
  );
  const { current } = row;
  const label = (field: string) => copy.editor.fieldLabel(field, row.id);
  const edit = (changes: Partial<Pick<Result, 'status' | 'finishSeconds'>>) =>
    dispatch({ type: 'fieldEdited', entity: 'result', bib: row.id, changes });

  return (
    <tr>
      <td className={`${cellClasses} tabular-nums`}>{row.id}</td>
      <td className={cellClasses}>{current.name}</td>
      <td className={cellClasses}>
        <select
          aria-label={label(headers.status)}
          className={fieldClasses}
          value={current.status}
          onChange={(event) => edit({ status: event.target.value as Result['status'] })}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {copy.editor.status[status]}
            </option>
          ))}
        </select>
      </td>
      <td className={cellClasses}>
        <input
          type="number"
          min={0}
          aria-label={label(headers.finishSeconds)}
          className={fieldClasses}
          disabled={current.status !== 'finished'}
          value={current.finishSeconds ?? ''}
          onChange={(event) => {
            const seconds = event.target.valueAsNumber;
            edit({ finishSeconds: Number.isInteger(seconds) ? seconds : null });
          }}
        />
      </td>
      <td className={cellClasses}>
        <div className="flex flex-wrap items-center gap-2">
          {row.dirty ? <span className="font-bold">{copy.editor.row.unsaved}</span> : null}
          <Button disabled={!row.dirty || save.isPending} onClick={() => save.mutate(current)}>
            {save.isPending ? copy.editor.row.saving : copy.editor.row.save}
          </Button>
          <Button
            variant="secondary"
            disabled={!row.dirty}
            onClick={() => {
              save.reset();
              dispatch({ type: 'reverted', entity: 'result', bib: row.id });
            }}
          >
            {copy.editor.row.revert}
          </Button>
        </div>
        {save.isError ? <p role="alert">{copy.editor.row.saveFailed}</p> : null}
      </td>
    </tr>
  );
}

export function ResultsEditor({ course }: { course: string }) {
  const rows = useEditorStore((state) => selectResultRowsForCourse(state, course));
  const captionId = useId();

  if (rows.length === 0) return <p>{copy.editor.results.empty}</p>;
  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="border-border-strong overflow-x-auto rounded-(--lg-radius) border"
    >
      <table className="w-full border-separate border-spacing-0 text-left">
        <caption id={captionId} className="px-3 py-2 text-left font-bold">
          {copy.editor.results.caption}
        </caption>
        <thead>
          <tr>
            {Object.values(headers).map((header) => (
              <th key={header} scope="col" className={headerClasses}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <ResultRow key={row.id} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
