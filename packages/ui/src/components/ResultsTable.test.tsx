import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResultsTable, type ResultsTableRow } from './ResultsTable';

const headers = {
  rank: 'Rank',
  bib: 'Bib',
  name: 'Name',
  ageGroup: 'Age group',
  time: 'Time',
  timeBehind: 'Behind',
};

const statusLabels = {
  DNF: 'Did not finish',
  DNS: 'Did not start',
  DSQ: 'Disqualified',
  OTL: 'Over the time limit',
};

const awardLabels = { medal: 'Medal', plaque: 'Plaque' };

const rows: ResultsTableRow[] = [
  {
    id: 'a',
    rank: 1,
    bib: 101,
    name: 'Ada Test',
    ageGroup: 'W25',
    status: 'finished',
    time: '28:41',
    timeBehind: null,
    medal: false,
    plaque: false,
  },
  {
    id: 'b',
    rank: 2,
    bib: 102,
    name: 'Bora Test',
    ageGroup: 'M30',
    status: 'finished',
    time: '29:13',
    timeBehind: '+0:32',
    medal: false,
    plaque: false,
  },
  {
    id: 'c',
    rank: null,
    bib: 103,
    name: 'Cem Test',
    ageGroup: 'M35',
    status: 'DNF',
    time: null,
    timeBehind: null,
    medal: false,
    plaque: false,
  },
  {
    id: 'd',
    rank: null,
    bib: 104,
    name: 'Defne Test',
    ageGroup: 'W40',
    status: 'OTL',
    time: null,
    timeBehind: null,
    medal: false,
    plaque: false,
  },
  {
    id: 'e',
    rank: null,
    bib: 105,
    name: 'Ece Test',
    ageGroup: 'W45',
    status: 'DNS',
    time: null,
    timeBehind: null,
    medal: false,
    plaque: false,
  },
  {
    id: 'f',
    rank: null,
    bib: 106,
    name: 'Fuat Test',
    ageGroup: 'M50',
    status: 'DSQ',
    time: null,
    timeBehind: null,
    medal: false,
    plaque: false,
  },
];

function renderTable(data: readonly ResultsTableRow[] = rows, lang = 'en') {
  return render(
    <ResultsTable
      lang={lang}
      caption="Sample results"
      headers={headers}
      statusLabels={statusLabels}
      awardLabels={awardLabels}
      emptyLabel="no value"
      rows={data}
    />,
  );
}

describe('ResultsTable structure', () => {
  it('is a table named by its visible caption', () => {
    renderTable();
    const table = screen.getByRole('table', { name: 'Sample results' });
    expect(table.querySelector('caption')?.textContent).toBe('Sample results');
  });

  it('has six column headers with scope="col", in order', () => {
    renderTable();
    const headerCells = screen.getAllByRole('columnheader');
    expect(headerCells.map((h) => h.textContent)).toEqual(Object.values(headers));
    for (const cell of headerCells) expect(cell.getAttribute('scope')).toBe('col');
  });

  it('makes each name a row header with scope="row"', () => {
    renderTable();
    const rowHeaders = screen.getAllByRole('rowheader');
    expect(rowHeaders.map((h) => h.textContent)).toEqual(rows.map((r) => r.name));
    for (const cell of rowHeaders) expect(cell.getAttribute('scope')).toBe('row');
  });

  it('keeps the header visible while the body scrolls', () => {
    renderTable();
    for (const cell of screen.getAllByRole('columnheader')) {
      expect(cell.className.split(/\s+/)).toEqual(expect.arrayContaining(['sticky', 'top-0']));
    }
  });

  it('puts the table in a labelled region that can be scrolled with the keyboard', () => {
    renderTable();
    const region = screen.getByRole('region', { name: 'Sample results' });
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.contains(screen.getByRole('table'))).toBe(true);
  });

  it('contains its visually hidden text, so the scroll region cannot widen the page', () => {
    renderTable();
    const region = screen.getByRole('region', { name: 'Sample results' });
    expect(region.className.split(/\s+/)).toEqual(
      expect.arrayContaining(['relative', 'overflow-auto']),
    );
  });

  it('renders the rows in the order given', () => {
    renderTable([...rows].reverse());
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual(
      [...rows].reverse().map((r) => r.name),
    );
  });
});

describe('ResultsTable status codes', () => {
  function cellFor(name: string): HTMLElement {
    const row = screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement;
    return within(row).getAllByRole('cell')[3] as HTMLElement;
  }

  it('spell out the meaning in visually hidden text, so it does not depend on hover', () => {
    renderTable();
    const hidden = cellFor('Cem Test').querySelector('.sr-only');
    expect(hidden?.textContent).toContain('Did not finish');
  });

  it('keep the hover expansion for sighted mouse users', () => {
    renderTable();
    expect(cellFor('Cem Test').querySelector('abbr')?.getAttribute('title')).toBe('Did not finish');
  });

  it('are marked as English when the page is Turkish, so a Turkish voice does not mispronounce them', () => {
    renderTable(rows, 'tr');
    expect(cellFor('Cem Test').querySelector('abbr')?.getAttribute('lang')).toBe('en');
  });

  it('need no lang attribute when the page is already English', () => {
    renderTable(rows, 'en');
    expect(cellFor('Cem Test').querySelector('abbr')?.hasAttribute('lang')).toBe(false);
  });

  it('keep the translated expansion in the page language, outside the English abbreviation', () => {
    renderTable(rows, 'tr');
    const abbr = cellFor('Cem Test').querySelector('abbr');
    expect(abbr?.textContent).toBe('DNF');
    expect(cellFor('Cem Test').querySelector('.sr-only')?.closest('abbr')).toBeNull();
  });
});

describe('ResultsTable header', () => {
  it('draws its own bottom border, so the line travels with the sticky header', () => {
    renderTable();
    const table = screen.getByRole('table');
    expect(table.className.split(/\s+/)).toEqual(
      expect.arrayContaining(['border-separate', 'border-spacing-0']),
    );
    for (const cell of screen.getAllByRole('columnheader')) {
      expect(cell.className.split(/\s+/)).toContain('border-b-2');
    }
  });
});

describe('ResultsTable last row', () => {
  it('has no bottom border of its own, because the scroll region already draws the outer edge', () => {
    renderTable();
    expect(screen.getByRole('table').className.split(/\s+/)).toContain(
      '[&>tbody>tr:last-child>*]:border-b-0',
    );
  });
});

describe('ResultsTable content', () => {
  function rowFor(name: string): HTMLElement {
    return screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement;
  }

  it('shows rank, bib, age group, time and time behind for a finisher', () => {
    renderTable();
    const cells = within(rowFor('Bora Test'))
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(cells).toEqual(['2', '102', 'M30', '29:13', '+0:32']);
  });

  it('shows a labelled empty value where a finisher has no time behind', () => {
    renderTable();
    const cells = within(rowFor('Ada Test')).getAllByRole('cell');
    expect(cells[4]?.textContent).toContain('no value');
  });

  it.each([
    ['Cem Test', 'DNF', 'Did not finish'],
    ['Defne Test', 'OTL', 'Over the time limit'],
    ['Ece Test', 'DNS', 'Did not start'],
    ['Fuat Test', 'DSQ', 'Disqualified'],
  ])(
    'shows %s with the status code %s as an abbreviation expanded to "%s"',
    (name, code, label) => {
      renderTable();
      const abbr = within(rowFor(name)).getByText(code);
      expect(abbr.tagName).toBe('ABBR');
      expect(abbr.getAttribute('title')).toBe(label);
    },
  );

  it('shows no time and no gap for a swimmer who did not finish', () => {
    renderTable();
    const cells = within(rowFor('Cem Test')).getAllByRole('cell');
    expect(cells[0]?.textContent).toContain('no value');
    expect(cells[4]?.textContent).toContain('no value');
  });

  it('does not use an abbreviation for finishers', () => {
    renderTable([rows[0] as ResultsTableRow]);
    expect(document.querySelector('abbr')).toBeNull();
  });

  it('uses tabular numbers so times line up', () => {
    renderTable();
    expect(within(rowFor('Ada Test')).getAllByRole('cell')[3]?.className).toContain('tabular-nums');
  });
});

describe('ResultsTable awards', () => {
  const awarded: ResultsTableRow[] = [
    { ...(rows[0] as ResultsTableRow), medal: true, plaque: true },
    { ...(rows[1] as ResultsTableRow), medal: true, plaque: false },
    rows[2] as ResultsTableRow,
  ];

  function nameCell(name: string): HTMLElement {
    return screen.getByRole('rowheader', { name: new RegExp(name) });
  }

  it('shows a plaque and a medal as words next to the name, not as colour alone', () => {
    renderTable(awarded);
    expect(nameCell('Ada Test').textContent).toContain('Plaque');
    expect(nameCell('Ada Test').textContent).toContain('Medal');
  });

  it('shows only a medal when there is no plaque', () => {
    renderTable(awarded);
    expect(nameCell('Bora Test').textContent).toContain('Medal');
    expect(nameCell('Bora Test').textContent).not.toContain('Plaque');
  });

  it('shows no award for a swimmer without one', () => {
    renderTable(awarded);
    expect(nameCell('Cem Test').textContent).toBe('Cem Test');
  });
});
