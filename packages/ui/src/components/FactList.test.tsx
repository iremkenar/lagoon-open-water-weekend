import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FactList } from './FactList';

describe('FactList', () => {
  const items = [
    { id: 'distance', label: 'Distance', value: '3 km' },
    { id: 'limit', label: 'Time limit', value: <strong>2:30:00</strong> },
  ];

  it('is a description list with a term for every value', () => {
    const { container } = render(<FactList items={items} />);
    expect(container.querySelector('dl')).not.toBeNull();
    expect([...container.querySelectorAll('dt')].map((t) => t.textContent)).toEqual([
      'Distance',
      'Time limit',
    ]);
    expect([...container.querySelectorAll('dd')].map((d) => d.textContent)).toEqual([
      '3 km',
      '2:30:00',
    ]);
  });

  it('accepts rich values such as abbreviations', () => {
    render(<FactList items={items} />);
    expect(screen.getByText('2:30:00').tagName).toBe('STRONG');
  });

  it('keeps each term and value together in a group', () => {
    const { container } = render(<FactList items={items} />);
    for (const group of container.querySelectorAll('dl > div')) {
      expect(group.querySelectorAll('dt')).toHaveLength(1);
      expect(group.querySelectorAll('dd')).toHaveLength(1);
    }
  });

  it('renders nothing for an empty list', () => {
    const { container } = render(<FactList items={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
