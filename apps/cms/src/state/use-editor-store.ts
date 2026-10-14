import { useStore } from 'zustand';
import { createEditorStore, type EditorStore } from './editor-store';

export const editorStore = createEditorStore();

export function useEditorStore<T>(selector: (state: EditorStore) => T): T {
  return useStore(editorStore, selector);
}
