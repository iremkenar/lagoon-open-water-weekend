import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import {
  editorReducer,
  initialEditorState,
  type EditorAction,
  type EditorState,
} from './editor-reducer';

export interface EditorStore extends EditorState {
  dispatch: (action: EditorAction) => void;
}

const devtoolsEnabled = typeof window !== 'undefined' && process.env.NODE_ENV !== 'production';

export function createEditorStore() {
  return createStore<EditorStore>()(
    devtools(
      (set) => ({
        ...initialEditorState,
        dispatch: (action) => set((state) => editorReducer(state, action), undefined, action.type),
      }),
      { name: 'editor', enabled: devtoolsEnabled },
    ),
  );
}
