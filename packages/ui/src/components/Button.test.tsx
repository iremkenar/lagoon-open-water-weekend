import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('is a native button that does not submit forms unless asked to', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('type')).toBe('button');
  });

  it('can be a submit button', () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('type')).toBe('submit');
  });

  it('runs its handler on click and on keyboard activation', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole('button', { name: 'Go' }));
    await user.tab();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does nothing when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('draws the primary variant as a yellow fill behind anthracite text, with a border', () => {
    render(<Button>Go</Button>);
    const classes = screen.getByRole('button').className.split(/\s+/);
    expect(classes).toEqual(
      expect.arrayContaining(['bg-accent', 'text-on-accent', 'border-2', 'border-button-border']),
    );
  });

  it('draws the secondary variant with a visible border and text on the surface', () => {
    render(<Button variant="secondary">Go</Button>);
    const classes = screen.getByRole('button').className.split(/\s+/);
    expect(classes).toEqual(
      expect.arrayContaining(['bg-surface', 'text-fg', 'border-2', 'border-border-strong']),
    );
    expect(classes).not.toContain('bg-accent');
  });

  it('offers a touch target of at least 44 px', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button').className).toContain('min-h-(--lg-space-touch)');
    expect(screen.getByRole('button').className).toContain('min-w-(--lg-space-touch)');
  });

  it('keeps extra classes and passes other attributes through', () => {
    render(
      <Button className="mt-4" aria-describedby="hint">
        Go
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button.className).toContain('mt-4');
    expect(button.getAttribute('aria-describedby')).toBe('hint');
  });
});
