// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  courseFinished,
  courseInProgress,
  courseUpcoming,
  courseWithoutSession,
  event,
} from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getEvent: vi.fn(), getCourses: vi.fn() };
vi.mock('../lib/api', () => ({
  getEvent: () => api.getEvent(),
  getCourses: () => api.getCourses(),
}));

import { CourseCards } from './CourseCards';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
  api.getCourses.mockResolvedValue([courseFinished, courseInProgress, courseUpcoming]);
});

async function render(locale: 'en' | 'tr') {
  return documentOf(await markupOf(CourseCards({ locale })));
}

describe('CourseCards', () => {
  it('lists every course as a card with a link to its page in the same language', async () => {
    const page = await render('en');
    expect(page.querySelectorAll('ul > li')).toHaveLength(3);
    expect([...page.querySelectorAll('h2 a, h3 a')].map((a) => a.getAttribute('href'))).toEqual([
      '/en/courses/1500m',
      '/en/courses/6km',
      '/en/courses/kids',
    ]);
  });

  it('shows the Turkish course names and links in Turkish', async () => {
    const page = await render('tr');
    expect(page.querySelector('li a')?.textContent).toBe('1,5 km yüzme');
    expect(page.querySelector('li a')?.getAttribute('href')).toBe('/tr/courses/1500m');
  });

  it('encodes the course id in the link', async () => {
    api.getCourses.mockResolvedValue([{ ...courseFinished, id: 'a b/c' }]);
    const page = await render('en');
    expect(page.querySelector('li a')?.getAttribute('href')).toBe('/en/courses/a%20b%2Fc');
  });

  it('shows the distance as a badge with the right decimal separator', async () => {
    expect((await render('en')).body.textContent).toContain('1.5 km');
    expect((await render('tr')).body.textContent).toContain('1,5 km');
  });

  it('labels each course upcoming, in progress or finished from the API status', async () => {
    const text = (await render('en')).body.textContent ?? '';
    expect(text).toContain('Finished');
    expect(text).toContain('In progress');
    expect(text).toContain('Upcoming');
    const turkish = (await render('tr')).body.textContent ?? '';
    expect(turkish).toContain('Tamamlandı');
    expect(turkish).toContain('Devam ediyor');
    expect(turkish).toContain('Yaklaşan');
  });

  it('shows the start in the event zone and names the zone from the message file', async () => {
    const text = (await render('en')).body.textContent ?? '';
    expect(text).toContain('08:30');
    expect(text).toContain('Türkiye time, UTC+3');
    expect((await render('tr')).body.textContent).toContain('Türkiye saati, UTC+3');
  });

  it('shows the time limit, or says there is none', async () => {
    const text = (await render('en')).body.textContent ?? '';
    expect(text).toContain('1\u00a0h 15\u00a0min');
    expect(text).toContain('No time limit');
  });

  it('shows the time limit in Turkish units from the message file', async () => {
    const text = (await render('tr')).body.textContent ?? '';
    expect(text).toContain('Süre sınırı: 1\u00a0sa 15\u00a0dk');
    expect(text).toContain('4\u00a0sa');
  });

  it('says the start time is to be announced when the course has no session, and shows no status', async () => {
    api.getCourses.mockResolvedValue([courseWithoutSession]);
    const text = (await render('en')).body.textContent ?? '';
    expect(text).toContain('Start time to be announced');
    expect(text).not.toMatch(/Upcoming|In progress|Finished/);
  });

  it('says so when there are no courses', async () => {
    api.getCourses.mockResolvedValue([]);
    const page = await render('en');
    expect(page.querySelector('ul')).toBeNull();
    expect(page.body.textContent).toContain('No courses are published yet');
  });

  it('lets an API failure through so the route error page shows', async () => {
    api.getCourses.mockRejectedValue(new Error('down'));
    await expect(CourseCards({ locale: 'en' })).rejects.toThrow('down');
  });
});
