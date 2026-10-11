import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('announces the loading label as a status', () => {
    render(<Skeleton label="Loading courses" />);
    expect(screen.getByRole('status', { name: '' }).textContent).toContain('Loading courses');
  });

  it('does not mark the announcing region busy, which would silence it', () => {
    render(<Skeleton label="Loading courses" />);
    expect(screen.getByRole('status').hasAttribute('aria-busy')).toBe(false);
  });

  it('keeps the label for screen readers only', () => {
    render(<Skeleton label="Loading courses" />);
    expect(screen.getByText('Loading courses').className).toContain('sr-only');
  });

  it('draws the requested number of placeholder lines, hidden from screen readers', () => {
    const { container } = render(<Skeleton label="x" lines={4} />);
    const lines = container.querySelectorAll('[data-skeleton-line]');
    expect(lines).toHaveLength(4);
    for (const line of lines) expect(line.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws three lines by default', () => {
    const { container } = render(<Skeleton label="x" />);
    expect(container.querySelectorAll('[data-skeleton-line]')).toHaveLength(3);
  });

  it('pulses only when the visitor accepts motion', () => {
    const { container } = render(<Skeleton label="x" />);
    const line = container.querySelector('[data-skeleton-line]');
    expect(line?.className).toContain('animate-pulse');
    expect(line?.className).toContain('motion-reduce:animate-none');
  });

  it('uses token colours for the placeholder', () => {
    const { container } = render(<Skeleton label="x" />);
    expect(container.querySelector('[data-skeleton-line]')?.className).toContain(
      'bg-surface-subtle',
    );
  });

  it('can be a block of cards', () => {
    const { container } = render(<Skeleton label="x" variant="cards" lines={2} />);
    expect(container.querySelectorAll('[data-skeleton-line]')).toHaveLength(2);
  });
});
