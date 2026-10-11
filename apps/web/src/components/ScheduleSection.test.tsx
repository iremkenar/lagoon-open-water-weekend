// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { event, sessions } from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getEvent: vi.fn(), getSessions: vi.fn() };
vi.mock('../lib/api', () => ({
  getEvent: () => api.getEvent(),
  getSessions: () => api.getSessions(),
}));

import { ScheduleSection } from './ScheduleSection';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
  api.getSessions.mockResolvedValue(sessions);
});

async function render(locale: 'en' | 'tr') {
  return documentOf(await markupOf(ScheduleSection({ locale })));
}

describe('ScheduleSection', () => {
  it('shows one labelled region for each race day, in order, with the date in the heading', async () => {
    const page = await render('en');
    const headings = [...page.querySelectorAll('section h2')].map((h) =>
      (h.textContent ?? '').replace(',', ''),
    );
    expect(headings).toEqual(['Friday 28 May 2027', 'Saturday 29 May 2027', 'Sunday 30 May 2027']);
    for (const section of page.querySelectorAll('section')) {
      expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')?.id);
    }
  });

  it('states the zone in which every time is shown', async () => {
    expect((await render('en')).body.textContent).toContain('Türkiye time, UTC+3');
    expect((await render('tr')).body.textContent).toContain('Türkiye saati, UTC+3');
  });

  it('shows a timed session with its local time, the zone and a link to its course', async () => {
    const page = await render('en');
    const time = page.querySelector('time');
    expect(time?.getAttribute('datetime')).toBe('2027-05-29T08:30:00+03:00');
    expect(time?.textContent).toBe('08:30 (Türkiye time, UTC+3)');
    const link = page.querySelector('li a');
    expect(link?.getAttribute('href')).toBe('/en/courses/1500m');
    expect(link?.textContent).toBe('1.5 km swim');
  });

  it('encodes the course id in the link', async () => {
    api.getSessions.mockResolvedValue([{ ...sessions[1], courseId: 'a b/c' }]);
    const page = await render('en');
    expect(page.querySelector('li a')?.getAttribute('href')).toBe('/en/courses/a%20b%2Fc');
  });

  it('says a session without a fixed time is to be announced, without a time element', async () => {
    const page = await render('en');
    expect(page.body.textContent).toContain('Time to be announced');
    expect(page.querySelectorAll('time')).toHaveLength(1);
  });

  it('says so when a day has no sessions', async () => {
    const page = await render('en');
    expect(page.body.textContent).toContain('No sessions on this day');
  });

  it('shows titles and places in Turkish', async () => {
    const page = await render('tr');
    expect(page.querySelector('li a')?.textContent).toBe('1,5 km yüzme');
    expect(page.querySelector('li a')?.getAttribute('href')).toBe('/tr/courses/1500m');
    expect(page.body.textContent).toContain('1 No’lu Plaj');
    expect(page.body.textContent).toContain('Saat daha sonra duyurulacak');
  });
});
