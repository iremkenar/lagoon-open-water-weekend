import { describe, expect, it } from 'vitest';
import { editorReducer, initialEditorState, type EditorState } from './editor-reducer';
import { entrants, results } from './fixtures.test-helper';
import {
  selectDirtyCount,
  selectEntrantRows,
  selectEntrantRowsForCourse,
  selectResultRows,
  selectResultRowsForCourse,
} from './selectors';

const hydrated = (): EditorState =>
  editorReducer(initialEditorState, { type: 'hydrated', entrants, results });

const withNameEdit = (state: EditorState, bib: number, name: string): EditorState =>
  editorReducer(state, { type: 'fieldEdited', entity: 'entrant', bib, changes: { name } });

describe('row selectors', () => {
  it('lists entrants in id order with the draft applied and a dirty flag', () => {
    const rows = selectEntrantRows(withNameEdit(hydrated(), 2, 'Renamed'));
    expect(rows.map((r) => r.id)).toEqual([1, 2, 3]);
    expect(rows.map((r) => r.dirty)).toEqual([false, true, false]);
    expect(rows[1]?.current.name).toBe('Renamed');
  });

  it('lists results the same way', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'result',
      bib: 1,
      changes: { status: 'DSQ' },
    });
    const rows = selectResultRows(edited);
    expect(rows[0]?.current.status).toBe('DSQ');
    expect(rows.map((r) => r.dirty)).toEqual([true, false, false]);
  });

  it('returns the same array while its inputs are unchanged', () => {
    const state = hydrated();
    const unrelated = { ...state, results: { ...state.results } };
    expect(selectEntrantRows(unrelated)).toBe(selectEntrantRows(state));
  });

  it('returns a new array when a draft changes', () => {
    const state = hydrated();
    expect(selectEntrantRows(withNameEdit(state, 1, 'Renamed'))).not.toBe(selectEntrantRows(state));
  });
});

describe('course selectors', () => {
  it('keeps the entrants of one course', () => {
    const rows = selectEntrantRowsForCourse(hydrated(), 'c1');
    expect(rows.map((r) => r.id)).toEqual([1, 3]);
  });

  it('keeps the results of one course', () => {
    const rows = selectResultRowsForCourse(hydrated(), 'c2');
    expect(rows.map((r) => r.id)).toEqual([2]);
  });

  it('returns the same array for the same state and course', () => {
    const state = hydrated();
    expect(selectEntrantRowsForCourse(state, 'c1')).toBe(selectEntrantRowsForCourse(state, 'c1'));
  });

  it('keeps a row in its saved course while its course is being edited', () => {
    const moved = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 1,
      changes: { courseId: 'c2' },
    });
    expect(selectEntrantRowsForCourse(moved, 'c1').map((r) => r.id)).toEqual([1, 3]);
    expect(selectEntrantRowsForCourse(moved, 'c2').map((r) => r.id)).toEqual([2]);
  });
});

describe('selectDirtyCount', () => {
  it('counts unsaved entrant and result rows together', () => {
    const edited = editorReducer(withNameEdit(hydrated(), 1, 'Renamed'), {
      type: 'fieldEdited',
      entity: 'result',
      bib: 2,
      changes: { status: 'DSQ' },
    });
    expect(selectDirtyCount(hydrated())).toBe(0);
    expect(selectDirtyCount(edited)).toBe(2);
  });
});
