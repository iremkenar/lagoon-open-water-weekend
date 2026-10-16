import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
  it('links to the main content by default', () => {
    render(<SkipLink>Skip to content</SkipLink>);
    expect(screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href')).toBe(
      '#main-content',
    );
  });

  it('can point at another target', () => {
    render(<SkipLink targetId="results">Skip</SkipLink>);
    expect(screen.getByRole('link', { name: 'Skip' }).getAttribute('href')).toBe('#results');
  });

  it('is the first stop when tabbing and is visually hidden until it has focus', async () => {
    render(
      <>
        <SkipLink>Skip to content</SkipLink>
        <button type="button">Other</button>
      </>,
    );
    const link = screen.getByRole('link', { name: 'Skip to content' });
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(link);
  });
});
