import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EntrantTable } from './EntrantTable';

const headers = { bib: 'Bib', name: 'Name', ageGroup: 'Age group' };
const rows = [
  { bib: 3, name: 'Ada Test', ageGroup: 'W 25-29' },
  { bib: 9, name: 'Bora Test', ageGroup: 'M 30-34' },
];

function renderTable(data = rows) {
  return render(
    <EntrantTable caption="Start list" headers={headers} emptyMessage="Nobody yet" rows={data} />,
  );
}

describe('EntrantTable', () => {
  it('is a table named by its visible caption', () => {
    renderTable();
    expect(screen.getByRole('table', { name: 'Start list' })).toBeTruthy();
  });

  it('has the bib, name and age group columns and nothing else', () => {
    renderTable();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(
      Object.values(headers),
    );
  });

  it('makes each name a row header', () => {
    renderTable();
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual([
      'Ada Test',
      'Bora Test',
    ]);
  });

  it('puts the table in a labelled region that scrolls by keyboard, with a sticky header', () => {
    renderTable();
    const region = screen.getByRole('region', { name: 'Start list' });
    expect(region.getAttribute('tabindex')).toBe('0');
    for (const cell of screen.getAllByRole('columnheader')) {
      expect(cell.className.split(/\s+/)).toEqual(expect.arrayContaining(['sticky', 'top-0']));
    }
  });

  it('says so when the list is empty', () => {
    renderTable([]);
    expect(screen.getByText('Nobody yet')).toBeTruthy();
  });
});
