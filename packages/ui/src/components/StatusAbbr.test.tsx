import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusAbbr } from './StatusAbbr';

describe('StatusAbbr', () => {
  it('shows the code as an abbreviation with its meaning on hover', () => {
    const { container } = render(<StatusAbbr code="OTL" label="Over the time limit" />);
    const abbr = container.querySelector('abbr');
    expect(abbr?.textContent).toBe('OTL');
    expect(abbr?.getAttribute('title')).toBe('Over the time limit');
  });

  it('hides the visible code from assistive technology', () => {
    const { container } = render(<StatusAbbr code="DNF" label="Did not finish" />);
    expect(container.querySelector('abbr')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('gives assistive technology the expansion in visually hidden text, and only that', () => {
    const { container } = render(<StatusAbbr code="DNF" label="Did not finish" />);
    const hidden = container.querySelector('.sr-only');
    expect(hidden?.textContent).toBe('Did not finish');
    expect(hidden?.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('leaves exactly one readable text for the status', () => {
    render(<StatusAbbr code="DSQ" label="Disqualified" />);
    expect(screen.getAllByText('Disqualified')).toHaveLength(1);
    expect(screen.queryByText('DSQ')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
