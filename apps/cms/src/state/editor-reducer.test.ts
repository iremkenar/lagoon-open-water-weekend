import { resultStatusSchema } from '@lagoon/router';
import { describe, expect, it } from 'vitest';
import { editorReducer, initialEditorState, type EditorState } from './editor-reducer';
import {
  entrantOne,
  entrantThree,
  entrantTwo,
  entrants,
  resultOne,
  resultTwo,
  results,
} from './fixtures.test-helper';

const hydrated = (): EditorState =>
  editorReducer(initialEditorState, { type: 'hydrated', entrants, results });

describe('hydrated', () => {
  it('stores entrants and results by bib in the order received', () => {
    const state = hydrated();
    expect(state.entrants.ids).toEqual([1, 2, 3]);
    expect(state.entrants.byId[2]).toEqual(entrantTwo);
    expect(state.results.ids).toEqual([1, 2, 3]);
    expect(state.results.byId[1]).toEqual(resultOne);
  });

  it('empties the tables when nothing is received', () => {
    const state = editorReducer(hydrated(), { type: 'hydrated', entrants: [], results: [] });
    expect(state.entrants).toEqual({ byId: {}, ids: [] });
    expect(state.results).toEqual({ byId: {}, ids: [] });
  });

  it('keeps an unsaved edit that still differs from the received row', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 1,
      changes: { name: 'Renamed' },
    });
    const state = editorReducer(edited, { type: 'hydrated', entrants, results });
    expect(state.entrantDrafts[1]?.name).toBe('Renamed');
  });

  it('drops the draft of a bib that is no longer received', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 3,
      changes: { age: 53 },
    });
    const state = editorReducer(edited, {
      type: 'hydrated',
      entrants: [entrantOne, entrantTwo],
      results,
    });
    expect(state.entrantDrafts).toEqual({});
  });

  it('drops a draft that now equals the received row', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 1,
      changes: { age: 31 },
    });
    const state = editorReducer(edited, {
      type: 'hydrated',
      entrants: [{ ...entrantOne, age: 31 }, entrantTwo, entrantThree],
      results,
    });
    expect(state.entrantDrafts).toEqual({});
  });
});

describe('fieldEdited', () => {
  it('starts a draft from the stored row and leaves the stored row alone', () => {
    const state = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 2,
      changes: { name: 'Renamed' },
    });
    expect(state.entrantDrafts[2]).toEqual({ ...entrantTwo, name: 'Renamed' });
    expect(state.entrants.byId[2]).toEqual(entrantTwo);
  });

  it('merges successive edits into one draft', () => {
    const first = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 2,
      changes: { name: 'Renamed' },
    });
    const state = editorReducer(first, {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 2,
      changes: { age: 42 },
    });
    expect(state.entrantDrafts[2]).toEqual({ ...entrantTwo, name: 'Renamed', age: 42 });
  });

  it('removes the draft when the edit restores the stored row', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 2,
      changes: { age: 42 },
    });
    const state = editorReducer(edited, {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 2,
      changes: { age: entrantTwo.age },
    });
    expect(state.entrantDrafts).toEqual({});
  });

  it('returns the same state for a bib that is not stored', () => {
    const before = hydrated();
    const after = editorReducer(before, {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 99,
      changes: { name: 'Nobody' },
    });
    expect(after).toBe(before);
  });

  it('does not change the previous state', () => {
    const before = hydrated();
    const snapshot = structuredClone(before);
    editorReducer(before, {
      type: 'fieldEdited',
      entity: 'result',
      bib: 1,
      changes: { status: 'DSQ' },
    });
    expect(before).toEqual(snapshot);
  });

  it.each(resultStatusSchema.options)(
    'sets a result to %s with a finish time only when finished',
    (status) => {
      const state = editorReducer(hydrated(), {
        type: 'fieldEdited',
        entity: 'result',
        bib: 1,
        changes: { status, finishSeconds: 1500 },
      });
      expect(state.resultDrafts[1]?.status).toBe(status);
      expect(state.resultDrafts[1]?.finishSeconds).toBe(status === 'finished' ? 1500 : null);
    },
  );

  it('clears the finish time when a finished result changes to another status', () => {
    const state = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'result',
      bib: 1,
      changes: { status: 'OTL' },
    });
    expect(state.resultDrafts[1]).toEqual({ ...resultOne, status: 'OTL', finishSeconds: null });
  });
});

describe('reverted', () => {
  it('removes the draft of one row', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'result',
      bib: 2,
      changes: { status: 'DSQ' },
    });
    const state = editorReducer(edited, { type: 'reverted', entity: 'result', bib: 2 });
    expect(state.resultDrafts).toEqual({});
  });

  it('returns the same state when the row has no draft', () => {
    const before = hydrated();
    expect(editorReducer(before, { type: 'reverted', entity: 'entrant', bib: 1 })).toBe(before);
  });
});

describe('saved', () => {
  it('stores the saved row and removes the draft', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'result',
      bib: 2,
      changes: { status: 'DSQ' },
    });
    const state = editorReducer(edited, {
      type: 'saved',
      entity: 'result',
      row: { ...resultTwo, status: 'DSQ' },
    });
    expect(state.results.byId[2]?.status).toBe('DSQ');
    expect(state.resultDrafts).toEqual({});
  });

  it('keeps a draft that was edited further while the save was running', () => {
    const edited = editorReducer(hydrated(), {
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 1,
      changes: { name: 'Second edit' },
    });
    const state = editorReducer(edited, {
      type: 'saved',
      entity: 'entrant',
      row: { ...entrantOne, name: 'First edit' },
    });
    expect(state.entrants.byId[1]?.name).toBe('First edit');
    expect(state.entrantDrafts[1]?.name).toBe('Second edit');
  });
});
