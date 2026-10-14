'use client';

import type { Entrant } from '@lagoon/router';
import { Button } from '@lagoon/ui';
import { useMutation } from '@tanstack/react-query';
import { useId } from 'react';
import { copy } from '../copy';
import { selectEntrantRowsForCourse, type EditorRow } from '../state/selectors';
import { editorStore, useEditorStore } from '../state/use-editor-store';
import { cellClasses, fieldClasses, headerClasses } from './classes';
import { useOperatorToken } from './EditorProviders';
import { useTRPC } from './trpc-react';
import { isUnauthorized } from './unauthorized';

const headers = copy.editor.entrants.headers;
const sexes = Object.keys(copy.editor.sex) as Entrant['sex'][];

function EntrantRow({ row, courseIds }: { row: EditorRow<Entrant>; courseIds: readonly string[] }) {
  const trpc = useTRPC();
  const { reject } = useOperatorToken();
  const { dispatch } = editorStore.getState();
  const save = useMutation(
    trpc.editor.updateEntrant.mutationOptions({
      onSuccess: (saved) => dispatch({ type: 'saved', entity: 'entrant', row: saved }),
      onError: (error) => {
        if (isUnauthorized(error)) reject();
      },
    }),
  );
  const { current } = row;
  const label = (field: string) => copy.editor.fieldLabel(field, row.id);
  const edit = (changes: Partial<Omit<Entrant, 'bib'>>) =>
    dispatch({ type: 'fieldEdited', entity: 'entrant', bib: row.id, changes });

  return (
    <tr>
      <td className={`${cellClasses} tabular-nums`}>{row.id}</td>
      <td className={cellClasses}>
        <input
          aria-label={label(headers.name)}
          className={fieldClasses}
          value={current.name}
          onChange={(event) => edit({ name: event.target.value })}
        />
      </td>
      <td className={cellClasses}>
        <select
          aria-label={label(headers.sex)}
          className={fieldClasses}
          value={current.sex}
          onChange={(event) => edit({ sex: event.target.value as Entrant['sex'] })}
        >
          {sexes.map((sex) => (
            <option key={sex} value={sex}>
              {copy.editor.sex[sex]}
            </option>
          ))}
        </select>
      </td>
      <td className={cellClasses}>
        <input
          type="number"
          min={0}
          max={120}
          aria-label={label(headers.age)}
          className={fieldClasses}
          value={current.age}
          onChange={(event) => {
            const age = event.target.valueAsNumber;
            if (Number.isInteger(age)) edit({ age });
          }}
        />
      </td>
      <td className={cellClasses}>
        <select
          aria-label={label(headers.course)}
          className={fieldClasses}
          value={current.courseId}
          onChange={(event) => edit({ courseId: event.target.value })}
        >
          {courseIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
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
              dispatch({ type: 'reverted', entity: 'entrant', bib: row.id });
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

export function EntrantsEditor({
  course,
  courseIds,
}: {
  course: string;
  courseIds: readonly string[];
}) {
  const rows = useEditorStore((state) => selectEntrantRowsForCourse(state, course));
  const captionId = useId();

  if (rows.length === 0) return <p>{copy.editor.entrants.empty}</p>;
  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="border-border-strong overflow-x-auto rounded-(--lg-radius) border"
    >
      <table className="w-full border-separate border-spacing-0 text-left">
        <caption id={captionId} className="px-3 py-2 text-left font-bold">
          {copy.editor.entrants.caption}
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
            <EntrantRow key={row.id} row={row} courseIds={courseIds} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
