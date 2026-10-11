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
    expect(link.className.split(/\s+/)).toEqual(
      expect.arrayContaining(['sr-only', 'focus:not-sr-only', 'focus:fixed']),
    );
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(link);
  });

  it('has a touch target of at least 44 px when shown', () => {
    render(<SkipLink>Skip</SkipLink>);
    expect(screen.getByRole('link').className).toContain('focus:min-h-(--lg-space-touch)');
  });

  it('is drawn as a yellow fill behind anthracite text with a border when shown', () => {
    render(<SkipLink>Skip</SkipLink>);
    expect(screen.getByRole('link').className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-accent', 'text-on-accent', 'border-2', 'border-button-border']),
    );
  });
});
