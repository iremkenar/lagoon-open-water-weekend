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

import { CourseSessions } from './CourseSessions';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
  api.getSessions.mockResolvedValue(sessions);
});

async function render(courseId: string, locale: 'en' | 'tr' = 'en') {
  return documentOf(await markupOf(CourseSessions({ courseId, locale })));
}

describe('CourseSessions', () => {
  it('lists only the sessions of this course, under a labelled heading', async () => {
    const page = await render('1500m');
    expect(page.querySelector('h2')?.textContent).toBe('When and where');
    expect(page.querySelectorAll('li')).toHaveLength(1);
    expect(page.body.textContent).toContain('1.5 km swim');
    expect(page.body.textContent).not.toContain('Registration');
  });

  it('shows the day, date, time and zone of the session', async () => {
    const text = (await render('1500m')).querySelector('time')?.textContent ?? '';
    expect(text).toContain('29 May 2027');
    expect(text).toContain('08:30');
    expect(text).toContain('Türkiye time, UTC+3');
  });

  it('does not link the session back to the page it is on', async () => {
    expect((await render('1500m')).querySelector('a')).toBeNull();
  });

  it('shows nothing for a course without sessions', async () => {
    expect((await render('kids')).body.textContent).toBe('');
  });

  it('speaks Turkish', async () => {
    const page = await render('1500m', 'tr');
    expect(page.querySelector('h2')?.textContent).toBe('Ne zaman ve nerede');
    expect(page.body.textContent).toContain('Türkiye saati, UTC+3');
  });
});
