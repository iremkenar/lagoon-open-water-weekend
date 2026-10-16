import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('shows its text inline', () => {
    render(<Badge>1.5 km</Badge>);
    expect(screen.getByText('1.5 km').tagName).toBe('SPAN');
  });

  it('keeps extra classes', () => {
    render(<Badge className="ml-2">x</Badge>);
    expect(screen.getByText('x').className).toContain('ml-2');
  });
});
