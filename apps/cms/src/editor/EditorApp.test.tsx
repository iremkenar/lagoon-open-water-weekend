import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copy } from '../copy';
import { initialEditorState } from '../state/editor-reducer';
import { entrants, results } from '../state/fixtures.test-helper';
import { editorStore } from '../state/use-editor-store';
import { EditorApp } from './EditorApp';
import { navigateTo } from './navigate';
import { stubCms } from './trpc-stub.test-helper';

vi.mock('./navigate', () => ({ navigateTo: vi.fn() }));

const organizer = { login: 'test-organizer', role: 'organizer' };
const data = { 'editor.entrants': entrants, 'editor.results': results };
const nameLabel = (bib: number) => copy.editor.fieldLabel(copy.editor.entrants.headers.name, bib);

beforeEach(() => {
  editorStore.setState(initialEditorState);
  window.history.replaceState(null, '', '/editor');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('EditorApp signed out', () => {
  it('offers a sign-in button and no token field', async () => {
    stubCms({ session: null, data });
    render(<EditorApp />);

    expect(await screen.findByRole('button', { name: copy.editor.signIn.button })).toBeTruthy();
    expect(screen.queryByLabelText(/token/i)).toBeNull();
    expect(screen.queryByLabelText(nameLabel(1))).toBeNull();
  });

  it('posts to the sign-in endpoint and goes to the address it returns', async () => {
    const { stub } = stubCms({ session: null, data });
    render(<EditorApp />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: copy.editor.signIn.button }));

    await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('http://provider.test/authorize'));
    const call = stub.mock.calls.find(([input]) => String(input) === '/auth/sign-in/social');
    expect(call?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      provider: 'provider',
      callbackURL: '/editor',
      errorCallbackURL: '/editor',
    });
  });

  it('does not follow a sign-in address that is not http or https', async () => {
    const { stub } = stubCms({ session: null, data });
    const original = stub.getMockImplementation()!;
    stub.mockImplementation(async (input, init) =>
      String(input) === '/auth/sign-in/social'
        ? Response.json({ url: 'javascript:alert(1)' })
        : original(input, init),
    );
    render(<EditorApp />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: copy.editor.signIn.button }));

    expect((await screen.findByRole('alert')).textContent).toBe(copy.editor.signIn.failed);
    expect(navigateTo).not.toHaveBeenCalledWith('javascript:alert(1)');
  });

  it.each([
    ['unable_to_create_user', copy.editor.signIn.denied],
    ['unable_to_create_session', copy.editor.signIn.denied],
    ['state_mismatch', copy.editor.signIn.failed],
  ])('explains the sign-in error %s from the address', async (reason, message) => {
    window.history.replaceState(null, '', `/editor?error=${reason}`);
    stubCms({ session: null, data });
    render(<EditorApp />);

    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });
});

describe('EditorApp signed in', () => {
  it('asks for an access cookie on load and again after a 401, then loads the lists', async () => {
    const { stub } = stubCms({ session: organizer, data, expireOnce: true });
    render(<EditorApp />);

    expect(await screen.findByLabelText(nameLabel(1))).toBeTruthy();
    const accessCalls = stub.mock.calls.filter(([input]) => String(input) === '/auth/access');
    expect(accessCalls).toHaveLength(2);
    expect(accessCalls.every(([, init]) => init?.method === 'POST')).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('marks a row as unsaved after an edit and enables its Save and Revert buttons', async () => {
    stubCms({ session: organizer, data });
    render(<EditorApp />);
    const user = userEvent.setup();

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

  it('sends no token or authorization header and keeps nothing in browser storage', async () => {
    const { stub } = stubCms({ session: organizer, data });
    render(<EditorApp />);
    await screen.findByLabelText(nameLabel(1));

    const calls = stub.mock.calls.filter(([input]) => String(input).includes('/trpc'));
    expect(calls.length).toBeGreaterThan(0);
    for (const [, init] of calls) {
      expect(new Headers(init?.headers).has('authorization')).toBe(false);
    }
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });

  it('shows who is signed in and goes back to the sign-in button after signing out', async () => {
    stubCms({ session: organizer, data });
    render(<EditorApp />);
    const user = userEvent.setup();

    expect(await screen.findByText(copy.editor.signedInAs('test-organizer'))).toBeTruthy();
    await user.click(screen.getByRole('button', { name: copy.editor.signOut }));

    expect(await screen.findByRole('button', { name: copy.editor.signIn.button })).toBeTruthy();
    expect(screen.queryByLabelText(nameLabel(1))).toBeNull();
  });

  it('returns to sign-in with a message when the session ends while editing', async () => {
    const { live } = stubCms({ session: organizer, data });
    render(<EditorApp />);
    await screen.findByLabelText(nameLabel(1));
    live.session = null;
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(nameLabel(1)), 'x');
    await user.click(
      screen.getAllByRole('button', { name: copy.editor.row.save })[0] as HTMLElement,
    );

    expect((await screen.findByRole('alert')).textContent).toBe(copy.editor.signIn.ended);
    expect(screen.getByRole('button', { name: copy.editor.signIn.button })).toBeTruthy();
  });

  it('says so when the role may not use the editor, and stays signed in', async () => {
    stubCms({ session: { login: 'test-marshal', role: 'marshal' }, data, forbidden: true });
    render(<EditorApp />);

    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(copy.editor.forbidden));
    expect(screen.getByText(copy.editor.signedInAs('test-marshal'))).toBeTruthy();
  });
});

describe('EditorApp with hostile text', () => {
  it('renders a hostile name and login as plain text', async () => {
    const hostile = '<img src=x onerror=alert(1)>';
    const hostileLogin = '<b id="injected">login</b>';
    stubCms({
      session: { login: hostileLogin, role: 'organizer' },
      data: {
        'editor.entrants': [{ ...entrants[0]!, name: hostile }],
        'editor.results': [{ ...results[0]!, name: hostile }],
      },
    });
    const { container } = render(<EditorApp />);

    const nameField = (await screen.findByLabelText(nameLabel(1))) as HTMLInputElement;
    expect(nameField.value).toBe(hostile);
    expect(screen.getByText(copy.editor.signedInAs(hostileLogin))).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('#injected')).toBeNull();
  });
});
