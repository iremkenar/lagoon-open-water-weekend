// @vitest-environment jsdom
import type { LiveMessage } from '@lagoon/router';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveRace, type LiveRaceLabels } from './LiveRace';

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
  }
  close() {
    return undefined;
  }
  receive(message: LiveMessage) {
    act(() => this.onmessage?.({ data: JSON.stringify(message) }));
  }
}

const labels: LiveRaceLabels = {
  button: 'Watch the demo race',
  caption: 'Demo race: 1.5 km swim',
  note: 'A simulated race.',
  rank: 'Rank',
  name: 'Name',
  progress: 'Progress',
  time: 'Time',
  finished: '{count} of {total} finished',
  connecting: 'Connecting',
  live: 'Live',
  reconnecting: 'Reconnecting',
  done: 'Race finished',
  expired: 'Demo ended, start again',
  failed: 'Could not connect',
};

const board = [
  { bib: 104, name: 'Swimmer 104', rank: 1, progress: 1, finishSeconds: 1450 },
  { bib: 101, name: 'Swimmer 101', rank: 2, progress: 0.5, finishSeconds: null },
];

const socket = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1] as FakeWebSocket;

beforeEach(() => {
  FakeWebSocket.instances = [];
  vi.stubGlobal('WebSocket', FakeWebSocket);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('LiveRace', () => {
  it('renders nothing when the browser has no WebSocket', () => {
    vi.stubGlobal('WebSocket', undefined);
    const { container } = render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    expect(container.innerHTML).toBe('');
  });

  it('offers the button and shows no board before it is pressed', () => {
    render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    expect(screen.getByRole('button', { name: 'Watch the demo race' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it('connects when pressed and shows the board with progress and finish times', async () => {
    render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    await userEvent.click(screen.getByRole('button', { name: 'Watch the demo race' }));
    expect(socket().url).toBe('ws://localhost:4000/live/demo');
    expect(screen.getByText('Connecting')).toBeTruthy();

    socket().receive({ type: 'hello', runId: 'run-12345678' });
    socket().receive({ type: 'update', seq: 0, board });

    const table = screen.getByRole('table', { name: 'Demo race: 1.5 km swim' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1] as HTMLElement).getAllByRole('cell')[0]?.textContent).toBe('1');
    expect(rows[1]?.textContent).toContain('Swimmer 104');
    expect(rows[1]?.textContent).toContain('100%');
    expect(rows[1]?.textContent).toContain('24:10');
    expect(rows[2]?.textContent).toContain('50%');
    expect(screen.getByText('Live')).toBeTruthy();
    expect(screen.getByText('1 of 2 finished').getAttribute('aria-live')).toBe('polite');
  });

  it('keeps focus on the button and ignores presses while the race is running', async () => {
    render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    const button = screen.getByRole('button', { name: 'Watch the demo race' });
    await userEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(button);
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('has its status and finished-count regions in the page before they have text', () => {
    render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('');
  });

  it('says the demo ended and lets the viewer start again', async () => {
    render(<LiveRace origin="http://localhost:4000" labels={labels} />);
    await userEvent.click(screen.getByRole('button', { name: 'Watch the demo race' }));
    socket().receive({ type: 'expired' });
    expect(screen.getByText('Demo ended, start again')).toBeTruthy();
    const button = screen.getByRole('button', { name: 'Watch the demo race' });
    expect(button.hasAttribute('disabled')).toBe(false);
    await userEvent.click(button);
    expect(FakeWebSocket.instances).toHaveLength(2);
  });
});
