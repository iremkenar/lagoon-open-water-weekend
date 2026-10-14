import type { Entrant, Result } from '@lagoon/router';

export interface Table<T> {
  byId: Record<number, T>;
  ids: number[];
}

export interface EditorState {
  entrants: Table<Entrant>;
  results: Table<Result>;
  entrantDrafts: Record<number, Entrant>;
  resultDrafts: Record<number, Result>;
}

export type EntrantChanges = Partial<Omit<Entrant, 'bib'>>;
export type ResultChanges = Partial<Pick<Result, 'status' | 'finishSeconds'>>;

export type EditorAction =
  | { type: 'hydrated'; entrants: readonly Entrant[]; results: readonly Result[] }
  | { type: 'fieldEdited'; entity: 'entrant'; bib: number; changes: EntrantChanges }
  | { type: 'fieldEdited'; entity: 'result'; bib: number; changes: ResultChanges }
  | { type: 'reverted'; entity: 'entrant' | 'result'; bib: number }
  | { type: 'saved'; entity: 'entrant'; row: Entrant }
  | { type: 'saved'; entity: 'result'; row: Result };

export const initialEditorState: EditorState = {
  entrants: { byId: {}, ids: [] },
  results: { byId: {}, ids: [] },
  entrantDrafts: {},
  resultDrafts: {},
};

function sameRow<T extends object>(a: T, b: T): boolean {
  const keys = Object.keys(a) as (keyof T)[];
  return keys.every((key) => Object.is(a[key], b[key]));
}

function normalize<T extends { bib: number }>(rows: readonly T[]): Table<T> {
  return {
    byId: Object.fromEntries(rows.map((row) => [row.bib, row])),
    ids: rows.map((row) => row.bib),
  };
}

function survivingDrafts<T extends { bib: number }>(
  drafts: Record<number, T>,
  table: Table<T>,
): Record<number, T> {
  const kept: Record<number, T> = {};
  for (const [id, draft] of Object.entries(drafts)) {
    const base = table.byId[Number(id)];
    if (base !== undefined && !sameRow(base, draft)) kept[Number(id)] = draft;
  }
  return kept;
}

function withoutDraft<T>(drafts: Record<number, T>, bib: number): Record<number, T> {
  const rest = { ...drafts };
  delete rest[bib];
  return rest;
}

function withDraft<T extends { bib: number }>(
  drafts: Record<number, T>,
  base: T,
  next: T,
): Record<number, T> {
  const rest = withoutDraft(drafts, base.bib);
  return sameRow(base, next) ? rest : { ...rest, [base.bib]: next };
}

function clearTimeUnlessFinished(result: Result): Result {
  return result.status === 'finished' ? result : { ...result, finishSeconds: null };
}

function afterSave<T extends { bib: number }>(
  table: Table<T>,
  drafts: Record<number, T>,
  row: T,
): { table: Table<T>; drafts: Record<number, T> } {
  const draft = drafts[row.bib];
  return {
    table: { ...table, byId: { ...table.byId, [row.bib]: row } },
    drafts: draft !== undefined && !sameRow(draft, row) ? drafts : withoutDraft(drafts, row.bib),
  };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'hydrated': {
      const entrants = normalize(action.entrants);
      const results = normalize(action.results);
      return {
        entrants,
        results,
        entrantDrafts: survivingDrafts(state.entrantDrafts, entrants),
        resultDrafts: survivingDrafts(state.resultDrafts, results),
      };
    }
    case 'fieldEdited': {
      if (action.entity === 'entrant') {
        const base = state.entrants.byId[action.bib];
        if (base === undefined) return state;
        const current = state.entrantDrafts[action.bib] ?? base;
        return {
          ...state,
          entrantDrafts: withDraft(state.entrantDrafts, base, { ...current, ...action.changes }),
        };
      }
      const base = state.results.byId[action.bib];
      if (base === undefined) return state;
      const current = state.resultDrafts[action.bib] ?? base;
      return {
        ...state,
        resultDrafts: withDraft(
          state.resultDrafts,
          base,
          clearTimeUnlessFinished({ ...current, ...action.changes }),
        ),
      };
    }
    case 'reverted': {
      if (action.entity === 'entrant') {
        if (state.entrantDrafts[action.bib] === undefined) return state;
        return { ...state, entrantDrafts: withoutDraft(state.entrantDrafts, action.bib) };
      }
      if (state.resultDrafts[action.bib] === undefined) return state;
      return { ...state, resultDrafts: withoutDraft(state.resultDrafts, action.bib) };
    }
    case 'saved': {
      if (action.entity === 'entrant') {
        const saved = afterSave(state.entrants, state.entrantDrafts, action.row);
        return { ...state, entrants: saved.table, entrantDrafts: saved.drafts };
      }
      const saved = afterSave(state.results, state.resultDrafts, action.row);
      return { ...state, results: saved.table, resultDrafts: saved.drafts };
    }
    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
