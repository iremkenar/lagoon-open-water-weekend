import { describe, expect, it, vi } from 'vitest';
import { createEditorStore } from './editor-store';
import { entrants, results } from './fixtures.test-helper';

describe('createEditorStore', () => {
  it('starts empty and exposes dispatch as its only function', () => {
    const state = createEditorStore().getState();
    const functions = Object.entries(state)
      .filter(([, value]) => typeof value === 'function')
      .map(([key]) => key);
    expect(functions).toEqual(['dispatch']);
    expect(state.entrants.ids).toEqual([]);
  });

  it('applies dispatched actions through the reducer', () => {
    const store = createEditorStore();
    store.getState().dispatch({ type: 'hydrated', entrants, results });
    store.getState().dispatch({
      type: 'fieldEdited',
      entity: 'entrant',
      bib: 1,
      changes: { name: 'Renamed' },
    });
    expect(store.getState().entrants.ids).toEqual([1, 2, 3]);
    expect(store.getState().entrantDrafts[1]?.name).toBe('Renamed');
  });

  it('does not notify subscribers when an action changes nothing', () => {
    const store = createEditorStore();
    store.getState().dispatch({ type: 'hydrated', entrants, results });
    const listener = vi.fn();
    store.subscribe(listener);
    store.getState().dispatch({ type: 'reverted', entity: 'entrant', bib: 1 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps separate stores independent', () => {
    const first = createEditorStore();
    const second = createEditorStore();
    first.getState().dispatch({ type: 'hydrated', entrants, results });
    expect(second.getState().entrants.ids).toEqual([]);
  });
});
