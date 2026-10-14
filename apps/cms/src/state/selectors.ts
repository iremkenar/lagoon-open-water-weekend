import type { Entrant, Result } from '@lagoon/router';
import type { EditorState, Table } from './editor-reducer';

export interface EditorRow<T> {
  id: number;
  current: T;
  dirty: boolean;
}

function memoizeLast<Args extends readonly unknown[], Value>(
  compute: (...args: Args) => Value,
): (...args: Args) => Value {
  let last: { args: Args; value: Value } | undefined;
  return (...args) => {
    if (last !== undefined && args.every((arg, index) => Object.is(arg, last?.args[index]))) {
      return last.value;
    }
    const value = compute(...args);
    last = { args, value };
    return value;
  };
}

function rowsFrom<T>(table: Table<T>, drafts: Record<number, T>): EditorRow<T>[] {
  return table.ids.map((id) => {
    const draft = drafts[id];
    return { id, current: draft ?? (table.byId[id] as T), dirty: draft !== undefined };
  });
}

const entrantRows = memoizeLast((table: Table<Entrant>, drafts: Record<number, Entrant>) =>
  rowsFrom(table, drafts),
);
const resultRows = memoizeLast((table: Table<Result>, drafts: Record<number, Result>) =>
  rowsFrom(table, drafts),
);
const entrantsInCourse = memoizeLast(
  (table: Table<Entrant>, rows: EditorRow<Entrant>[], courseId: string) =>
    rows.filter((row) => table.byId[row.id]?.courseId === courseId),
);
const resultsInCourse = memoizeLast(
  (table: Table<Result>, rows: EditorRow<Result>[], courseId: string) =>
    rows.filter((row) => table.byId[row.id]?.courseId === courseId),
);

export const selectEntrantRows = (state: EditorState) =>
  entrantRows(state.entrants, state.entrantDrafts);

export const selectResultRows = (state: EditorState) =>
  resultRows(state.results, state.resultDrafts);

export const selectEntrantRowsForCourse = (state: EditorState, courseId: string) =>
  entrantsInCourse(state.entrants, selectEntrantRows(state), courseId);

export const selectResultRowsForCourse = (state: EditorState, courseId: string) =>
  resultsInCourse(state.results, selectResultRows(state), courseId);

export const selectDirtyCount = (state: EditorState) =>
  Object.keys(state.entrantDrafts).length + Object.keys(state.resultDrafts).length;
