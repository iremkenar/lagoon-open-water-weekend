// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { event, publishedStartList, unpublishedStartList } from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getEvent: vi.fn(), getStartList: vi.fn() };
vi.mock('../lib/api', () => ({
  getEvent: () => api.getEvent(),
  getStartList: (id: string) => api.getStartList(id),
}));

import { CourseStartList } from './CourseStartList';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
  api.getStartList.mockResolvedValue(publishedStartList);
});

async function render(locale: 'en' | 'tr' = 'en') {
  return documentOf(
    await markupOf(CourseStartList({ courseId: '1500m', courseTitle: '1.5 km swim', locale })),
  );
}

describe('CourseStartList', () => {
  it('asks for the start list of the course', async () => {
    await render();
    expect(api.getStartList).toHaveBeenCalledWith('1500m');
  });

  it('shows bib, name and age group in a table named after the course', async () => {
    const page = await render();
    expect(page.querySelector('caption')?.textContent).toBe('Start list: 1.5 km swim');
    expect([...page.querySelectorAll('th[scope="col"]')].map((h) => h.textContent)).toEqual([
      'Bib',
      'Name',
      'Age group',
    ]);
    expect(page.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('writes the age group with K and E in Turkish and W and M in English', async () => {
    expect((await render('en')).querySelector('tbody tr td:nth-of-type(2)')?.textContent).toBe(
      'W 14-15',
    );
    const turkish = await render('tr');
    expect(
      [...turkish.querySelectorAll('tbody tr')].map(
        (r) => r.querySelectorAll('td')[1]?.textContent,
      ),
    ).toEqual(['K 14-15', 'E 14-15']);
  });

  it('shows the Turkish headings', async () => {
    const page = await render('tr');
    expect(page.querySelector('caption')?.textContent).toBe('Başlangıç listesi: 1.5 km swim');
  });

  it('says when the list will be published, with the zone, and shows no names', async () => {
    api.getStartList.mockResolvedValue(unpublishedStartList);
    const page = await render();
    expect(page.body.textContent).toContain('The start list will be published on');
    expect(page.body.textContent).toContain('12:00');
    expect(page.body.textContent).toContain('Türkiye time, UTC+3');
    expect(page.body.textContent).not.toContain('Swimmer');
    expect(page.querySelector('table')).toBeNull();
  });

  it('shows the team note for the relay', async () => {
    api.getStartList.mockResolvedValue({ kind: 'teams' });
    expect((await render()).body.textContent).toContain(
      'Team start lists for the relay are not part of this demo.',
    );
  });

  it('shows the team note for the relay in Turkish', async () => {
    api.getStartList.mockResolvedValue({ kind: 'teams' });
    expect((await render('tr')).body.textContent).toContain(
      'Bayrak takım başlangıç listeleri bu demonun kapsamı dışındadır.',
    );
  });

  it('says so when a published list is empty', async () => {
    api.getStartList.mockResolvedValue({ kind: 'published', entrants: [] });
    expect((await render()).body.textContent).toContain('No entrants on this course yet');
  });
});
