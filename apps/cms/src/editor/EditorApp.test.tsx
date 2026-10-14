import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copy } from '../copy';
import { initialEditorState } from '../state/editor-reducer';
import { entrants, results } from '../state/fixtures.test-helper';
import { editorStore } from '../state/use-editor-store';
import { EditorApp } from './EditorApp';
import { stubTrpc } from './trpc-stub.test-helper';

const token = 'test-operator-token';
const nameLabel = (bib: number) => copy.editor.fieldLabel(copy.editor.entrants.headers.name, bib);

async function unlock(value: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(copy.editor.token.label), value);
  await user.click(screen.getByRole('button', { name: copy.editor.token.submit }));
  return user;
}

beforeEach(() => {
  editorStore.setState(initialEditorState);
  stubTrpc({
    token,
    data: { 'editor.entrants': entrants, 'editor.results': results },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('EditorApp', () => {
  it('marks a row as unsaved after an edit and enables its Save and Revert buttons', async () => {
    render(<EditorApp />);
    const user = await unlock(token);

    const nameField = await screen.findByLabelText(nameLabel(1));
    const row = within(nameField.closest('tr') as HTMLElement);
    const save = row.getByRole('button', { name: copy.editor.row.save }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(row.queryByText(copy.editor.row.unsaved)).toBeNull();

    await user.type(nameField, ' Jr');

    expect(row.getByText(copy.editor.row.unsaved)).toBeTruthy();
    expect(save.disabled).toBe(false);
    expect(
      (row.getByRole('button', { name: copy.editor.row.revert }) as HTMLButtonElement).disabled,
    ).toBe(false);
    expect((nameField as HTMLInputElement).value).toBe('Test One Jr');
  });

  it('shows an error and asks again when the token is rejected, keeping it out of storage', async () => {
    render(<EditorApp />);
    await unlock('wrong-token');

    expect((await screen.findByRole('alert')).textContent).toBe(copy.editor.token.rejected);
    expect(screen.getByLabelText(copy.editor.token.label)).toBeTruthy();
    expect(screen.queryByLabelText(nameLabel(1))).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });
});
