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

  it('is a yellow fill behind anthracite text with a border, never yellow text', () => {
    render(<EntryTile href="/a" title="A" description="B" />);
    const classes = screen.getByRole('link').className.split(/\s+/);
    expect(classes).toEqual(
      expect.arrayContaining(['bg-accent', 'text-on-accent', 'border-2', 'border-button-border']),
    );
    expect(classes).not.toContain('text-accent');
  });

  it('is a large touch target', () => {
    render(<EntryTile href="/a" title="A" description="B" />);
    expect(screen.getByRole('link').className).toContain('min-h-');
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
