import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorPanel } from './ErrorPanel';

const props = {
  title: 'Something went wrong',
  message: 'The page could not be loaded.',
  retryLabel: 'Try again',
  homeLabel: 'Back to the home page',
  homeHref: '/en',
};

describe('ErrorPanel', () => {
  it('has a level-one heading and a message', () => {
    render(<ErrorPanel {...props} onRetry={() => undefined} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeTruthy();
    expect(screen.getByText('The page could not be loaded.')).toBeTruthy();
  });

  it('announces only the message as an alert, not the heading, reference or buttons', () => {
    render(<ErrorPanel {...props} reference="Reference: abc123" onRetry={() => undefined} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('The page could not be loaded.');
    expect(alert.contains(screen.getByRole('heading'))).toBe(false);
    expect(alert.contains(screen.getByRole('button'))).toBe(false);
  });

  it('moves focus to its heading when it appears, so the problem is announced and keyboard users start here', () => {
    render(<ErrorPanel {...props} onRetry={() => undefined} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
  });

  it('retries from the button with the mouse and the keyboard', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<ErrorPanel {...props} onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onRetry).toHaveBeenCalledTimes(3);
  });

  it('offers a link home', () => {
    render(<ErrorPanel {...props} onRetry={() => undefined} />);
    expect(screen.getByRole('link', { name: 'Back to the home page' }).getAttribute('href')).toBe(
      '/en',
    );
  });

  it('reaches the retry button first, then the link, with Tab', async () => {
    render(<ErrorPanel {...props} onRetry={() => undefined} />);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link'));
  });

  it('takes the language of the text it is given', () => {
    const { container } = render(<ErrorPanel {...props} lang="tr" onRetry={() => undefined} />);
    expect(container.firstElementChild?.getAttribute('lang')).toBe('tr');
  });

  it('shows the reference text exactly as given, and only when given one', () => {
    const { rerender } = render(<ErrorPanel {...props} onRetry={() => undefined} />);
    expect(screen.queryByText(/abc123/)).toBeNull();
    rerender(<ErrorPanel {...props} reference="Referans: abc123" onRetry={() => undefined} />);
    expect(screen.getByText('Referans: abc123')).toBeTruthy();
  });
});
