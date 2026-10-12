// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  event,
  notStartedStandings,
  teamStandings,
  timedStandings,
  untimedStandings,
} from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getEvent: vi.fn(), getStandings: vi.fn() };
vi.mock('../lib/api', () => ({
  getEvent: () => api.getEvent(),
  getStandings: (id: string) => api.getStandings(id),
}));

import { CourseResults } from './CourseResults';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
  api.getStandings.mockResolvedValue(timedStandings);
});

async function render(locale: 'en' | 'tr' = 'en', title = '1.5 km swim') {
  return documentOf(
    await markupOf(CourseResults({ courseId: '1500m', courseTitle: title, locale })),
  );
}

const bodyRows = (page: Document) => [...page.querySelectorAll('tbody tr')];

describe('CourseResults for a timed course', () => {
  it('asks for the standings of the course', async () => {
    await render();
    expect(api.getStandings).toHaveBeenCalledWith('1500m');
  });

  it('names the table after the course and shows the six columns', async () => {
    const page = await render();
    expect(page.querySelector('caption')?.textContent).toBe('Results: 1.5 km swim');
    expect([...page.querySelectorAll('th[scope="col"]')].map((h) => h.textContent)).toEqual([
      'Rank',
      'Bib',
      'Name',
      'Age group',
      'Time',
      'Time behind',
    ]);
  });

  it('lists finishers first and then the non-finishers in the order the API gives', async () => {
    const page = await render();
    expect(bodyRows(page).map((r) => r.querySelector('td:nth-of-type(2)')?.textContent)).toEqual([
      '101',
      '102',
      '110',
      '117',
      '113',
      '116',
      '115',
      '114',
    ]);
  });

  it('shows rank, finish time and time behind for a finisher', async () => {
    const row = bodyRows(await render())[1] as Element;
    const cells = [...row.querySelectorAll('td')].map((c) => c.textContent);
    expect(cells[0]).toBe('2');
    expect(cells[3]).toBe('26:00');
    expect(cells[4]).toBe('+1:00');
  });

  it('shows hours for a long finish time and leaves the winner with no time behind', async () => {
    const rows = bodyRows(await render());
    expect(rows[2]?.querySelectorAll('td')[3]?.textContent).toBe('1:56:40');
    expect(rows[2]?.querySelectorAll('td')[4]?.textContent).toBe('+1:31:40');
    expect(rows[0]?.querySelectorAll('td')[4]?.textContent).not.toMatch(/\+/);
  });

  it('writes the age group with W and M in English', async () => {
    const rows = bodyRows(await render());
    expect(rows[1]?.querySelectorAll('td')[2]?.textContent).toBe('M 14-15');
  });

  it('writes the age group with K and E in Turkish, for finishers and non-finishers', async () => {
    const rows = bodyRows(await render('tr', '1,5 km yüzme'));
    expect(rows[0]?.querySelectorAll('td')[2]?.textContent).toBe('K 14-15');
    expect(rows[1]?.querySelectorAll('td')[2]?.textContent).toBe('E 14-15');
    expect(rows[4]?.querySelectorAll('td')[2]?.textContent).toBe('K 30-34');
  });

  it('shows the age group of finishers and of non-finishers', async () => {
    const rows = bodyRows(await render());
    expect(rows[0]?.querySelectorAll('td')[2]?.textContent).toBe('W 14-15');
    expect(rows[4]?.querySelectorAll('td')[2]?.textContent).toBe('W 30-34');
  });

  it('marks plaques and medals in words', async () => {
    const rows = bodyRows(await render());
    expect(rows[0]?.querySelector('th')?.textContent).toContain('Plaque');
    expect(rows[0]?.querySelector('th')?.textContent).toContain('Medal');
    expect(rows[3]?.querySelector('th')?.textContent).toBe('Swimmer 117');
  });

  it('explains every status code in text', async () => {
    const page = await render();
    const text = bodyRows(page)
      .slice(4)
      .map((r) => r.textContent)
      .join(' ');
    for (const expected of [
      'Did not finish',
      'Over the time limit',
      'Disqualified',
      'Did not start',
    ]) {
      expect(text).toContain(expected);
    }
  });

  it('shows the same data in Turkish', async () => {
    const page = await render('tr', '1,5 km yüzme');
    expect(page.querySelector('caption')?.textContent).toBe('Sonuçlar: 1,5 km yüzme');
    expect(page.querySelectorAll('th[scope="col"]')[5]?.textContent).toBe('Fark');
    expect(page.body.textContent).toContain('Madalya');
    expect(page.body.textContent).toContain('Bitiremedi');
  });

  it('hides each visible status code from assistive technology and reads the expansion once', async () => {
    const page = await render();
    const nonFinishers = bodyRows(page).slice(4);
    for (const row of nonFinishers) {
      expect(row.querySelector('abbr')?.getAttribute('aria-hidden')).toBe('true');
      expect(row.querySelectorAll('.sr-only')).toHaveLength(1);
    }
    expect(page.querySelector('abbr[title="Did not finish"]')?.textContent).toBe('DNF');
  });

  it('gives the expansion in the language of the page', async () => {
    const page = await render('tr', '1,5 km yüzme');
    expect(page.querySelector('abbr[title="Bitiremedi"]')?.textContent).toBe('DNF');
    expect(page.querySelector('.sr-only')?.textContent).toBe('Bitiremedi');
  });

  it('shows dashes hidden from screen readers for rank and time behind, and never "no value"', async () => {
    const page = await render();
    const row = bodyRows(page)[4] as Element;
    for (const index of [0, 4]) {
      expect(
        row.querySelectorAll('td')[index]?.querySelector('[aria-hidden="true"]')?.textContent,
      ).toBe('–');
    }
    expect(page.body.textContent).not.toContain('no value');
  });

  it('says so when nobody has a result yet', async () => {
    api.getStandings.mockResolvedValue({ kind: 'timed', finishers: [], nonFinishers: [] });
    const page = await render();
    expect(page.querySelector('table')).toBeNull();
    expect(page.body.textContent).toContain('No results yet');
  });
});

describe('CourseResults for an untimed course', () => {
  beforeEach(() => api.getStandings.mockResolvedValue(untimedStandings));

  it('shows a plain finisher list without time, rank or status', async () => {
    const page = await render('en', "Kids' fun swim");
    expect(page.querySelector('caption')?.textContent).toBe("Finishers: Kids' fun swim");
    expect([...page.querySelectorAll('th[scope="col"]')].map((h) => h.textContent)).toEqual([
      'Bib',
      'Name',
      'Age group',
    ]);
    expect(bodyRows(page)).toHaveLength(2);
  });

  it('says the course is untimed', async () => {
    expect((await render()).body.textContent).toContain('This course is untimed');
  });
});

describe('CourseResults for a team course', () => {
  it('shows the note and no table', async () => {
    api.getStandings.mockResolvedValue(teamStandings);
    const page = await render('en', '4x500 m relay');
    expect(page.body.textContent).toContain(
      'Team results for the relay are not part of this demo.',
    );
    expect(page.querySelector('table')).toBeNull();
  });

  it('shows the note in Turkish', async () => {
    api.getStandings.mockResolvedValue(teamStandings);
    expect((await render('tr')).body.textContent).toContain(
      'Bayrak takım sonuçları bu demonun kapsamı dışındadır.',
    );
  });
});

describe('CourseResults before the course starts', () => {
  beforeEach(() => api.getStandings.mockResolvedValue(notStartedStandings));

  it('names the start with the zone and shows no table', async () => {
    const page = await render();
    expect(page.body.textContent).toContain('Results will appear after the start on');
    expect(page.body.textContent).toContain('10:00');
    expect(page.body.textContent).toContain('Türkiye time, UTC+3');
    expect(page.querySelector('table')).toBeNull();
  });

  it('says so when the course has no start time', async () => {
    api.getStandings.mockResolvedValue({ kind: 'notStarted', startsAt: null });
    expect((await render()).body.textContent).toContain(
      'Results will appear once the course has a start time.',
    );
  });
});
