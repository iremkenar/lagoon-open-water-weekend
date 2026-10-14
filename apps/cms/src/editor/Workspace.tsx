'use client';

import { useQuery } from '@tanstack/react-query';
import { TRPCClientError } from '@trpc/client';
import { useEffect, useId, useMemo, useState } from 'react';
import { copy } from '../copy';
import { editorStore } from '../state/use-editor-store';
import { fieldClasses } from './classes';
import { useOperatorToken } from './EditorProviders';
import { EntrantsEditor } from './EntrantsEditor';
import { ResultsEditor } from './ResultsEditor';
import { useTRPC } from './trpc-react';

function isUnauthorized(error: unknown): boolean {
  return error instanceof TRPCClientError && error.data?.code === 'UNAUTHORIZED';
}

export function Workspace() {
  const trpc = useTRPC();
  const { reject } = useOperatorToken();
  const entrantsQuery = useQuery(trpc.editor.entrants.queryOptions());
  const resultsQuery = useQuery(trpc.editor.results.queryOptions());
  const [chosen, setChosen] = useState<string | null>(null);
  const selectId = useId();
  const entrants = entrantsQuery.data;
  const results = resultsQuery.data;
  const unauthorized = isUnauthorized(entrantsQuery.error) || isUnauthorized(resultsQuery.error);

  useEffect(() => {
    if (entrants !== undefined && results !== undefined) {
      editorStore.getState().dispatch({ type: 'hydrated', entrants, results });
    }
  }, [entrants, results]);

  useEffect(() => {
    if (unauthorized) reject();
  }, [unauthorized, reject]);

  const courseIds = useMemo(
    () => [...new Set([...(entrants ?? []), ...(results ?? [])].map((row) => row.courseId))],
    [entrants, results],
  );

  if (unauthorized) return null;
  if (entrantsQuery.isError || resultsQuery.isError) {
    return <p role="alert">{copy.editor.loadFailed}</p>;
  }
  if (entrants === undefined || results === undefined) return <p>{copy.editor.loading}</p>;

  const course = chosen ?? courseIds[0] ?? '';
  return (
    <div className="space-y-6">
      <div className="max-w-xs space-y-2">
        <label htmlFor={selectId} className="block font-bold">
          {copy.editor.course}
        </label>
        <select
          id={selectId}
          className={fieldClasses}
          value={course}
          onChange={(event) => setChosen(event.target.value)}
        >
          {courseIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </div>
      <EntrantsEditor course={course} courseIds={courseIds} />
      <ResultsEditor course={course} />
    </div>
  );
}
