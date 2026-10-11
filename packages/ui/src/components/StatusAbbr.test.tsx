import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusAbbr } from './StatusAbbr';

describe('StatusAbbr', () => {
  it('shows the code as an abbreviation with its meaning', () => {
    render(<StatusAbbr code="OTL" label="Over the time limit" lang="en" />);
    const abbr = screen.getByText('OTL');
    expect(abbr.tagName).toBe('ABBR');
    expect(abbr.getAttribute('title')).toBe('Over the time limit');
  });

  it('speaks the meaning for screen readers and touch users', () => {
    render(<StatusAbbr code="DNF" label="Did not finish" lang="en" />);
    expect(screen.getByText('(Did not finish)', { exact: false }).className).toContain('sr-only');
  });

  it('marks the code as English when the page is not English', () => {
    render(<StatusAbbr code="DSQ" label="Diskalifiye" lang="tr" />);
    expect(screen.getByText('DSQ').getAttribute('lang')).toBe('en');
  });

  it('leaves the language alone on an English page', () => {
    render(<StatusAbbr code="DSQ" label="Disqualified" lang="en" />);
    expect(screen.getByText('DSQ').hasAttribute('lang')).toBe(false);
  });
});
