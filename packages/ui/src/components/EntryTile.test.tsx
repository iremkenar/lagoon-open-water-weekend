import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EntryTile } from './EntryTile';

describe('EntryTile', () => {
  it('is a single link named by its title and described by its text', () => {
    render(<EntryTile href="/en/courses" title="Courses" description="Pick a distance" />);
    const link = screen.getByRole('link', { name: /Courses/ });
    expect(link.getAttribute('href')).toBe('/en/courses');
    expect(link.textContent).toContain('Pick a distance');
  });

  it('can be focused with the keyboard', async () => {
    render(<EntryTile href="/a" title="A" description="B" />);
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('link'));
  });

  it('hides its decorative arrow from screen readers', () => {
    const { container } = render(<EntryTile href="/a" title="A" description="B" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
