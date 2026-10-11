import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KeyDates, type KeyDateItem } from './KeyDates';

const items: KeyDateItem[] = [
  {
    id: 'registration',
    label: 'Registration closes',
    dateTime: '2027-05-24T17:00:00+03:00',
    display: 'Mon 24 May 2027, 17:00 (Türkiye time)',
  },
  {
    id: 'start-lists',
    label: 'Start lists published',
    dateTime: '2027-05-26T12:00:00+03:00',
    display: 'Wed 26 May 2027, 12:00 (Türkiye time)',
  },
  { id: 'weekend', label: 'Race weekend', display: '28 to 30 May 2027' },
];

describe('KeyDates', () => {
  it('is a region named by its heading', () => {
    render(<KeyDates heading="Key dates" items={items} />);
    expect(screen.getByRole('region', { name: 'Key dates' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Key dates' })).toBeTruthy();
  });

  it('uses the given heading level', () => {
    render(<KeyDates heading="Key dates" headingLevel={3} items={items} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeTruthy();
  });

  it('pairs every label with its date in a description list', () => {
    const { container } = render(<KeyDates heading="Key dates" items={items} />);
    const terms = [...container.querySelectorAll('dt')].map((t) => t.textContent);
    const values = [...container.querySelectorAll('dd')].map((d) => d.textContent);
    expect(terms).toEqual(['Registration closes', 'Start lists published', 'Race weekend']);
    expect(values).toEqual([
      'Mon 24 May 2027, 17:00 (Türkiye time)',
      'Wed 26 May 2027, 12:00 (Türkiye time)',
      '28 to 30 May 2027',
    ]);
  });

  it('marks a moment up as a time element with its machine-readable value and offset', () => {
    const { container } = render(<KeyDates heading="Key dates" items={items} />);
    const times = container.querySelectorAll('time');
    expect(times).toHaveLength(2);
    expect(times[0]?.getAttribute('datetime')).toBe('2027-05-24T17:00:00+03:00');
    expect(times[0]?.textContent).toContain('Türkiye time');
  });

  it('shows a range as plain text when there is no single moment', () => {
    render(<KeyDates heading="Key dates" items={items} />);
    const region = screen.getByRole('region');
    expect(within(region).getByText('28 to 30 May 2027').tagName).toBe('DD');
  });

  it('draws labels in yellow on the dark surface only', () => {
    const { container } = render(<KeyDates heading="Key dates" items={items} />);
    expect(container.firstElementChild?.className).toContain('bg-surface-inverse');
    expect(container.querySelector('dt')?.className).toContain('text-accent-on-dark');
  });

  it('renders nothing for an empty list of dates', () => {
    const { container } = render(<KeyDates heading="Key dates" items={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
