import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('shows its text inline', () => {
    render(<Badge>1.5 km</Badge>);
    expect(screen.getByText('1.5 km').tagName).toBe('SPAN');
  });

  it('draws the neutral tone on the subtle surface with a visible border', () => {
    render(<Badge>x</Badge>);
    expect(screen.getByText('x').className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-surface-subtle', 'text-fg', 'border', 'border-border-strong']),
    );
  });

  it('draws the accent tone as a yellow fill behind anthracite text', () => {
    render(<Badge tone="accent">x</Badge>);
    const classes = screen.getByText('x').className.split(/\s+/);
    expect(classes).toEqual(expect.arrayContaining(['bg-accent', 'text-on-accent']));
    expect(classes).not.toContain('text-accent');
  });

  it('draws the inverse tone on the dark surface', () => {
    render(<Badge tone="inverse">x</Badge>);
    expect(screen.getByText('x').className.split(/\s+/)).toEqual(
      expect.arrayContaining(['bg-surface-inverse', 'text-fg-inverse']),
    );
  });

  it('keeps extra classes', () => {
    render(<Badge className="ml-2">x</Badge>);
    expect(screen.getByText('x').className).toContain('ml-2');
  });
});
