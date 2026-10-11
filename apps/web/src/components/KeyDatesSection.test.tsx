// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { event } from '../fixtures.test-helper';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getEvent: vi.fn() };
vi.mock('../lib/api', () => ({ getEvent: () => api.getEvent() }));

import { KeyDatesSection } from './KeyDatesSection';

beforeEach(() => {
  api.getEvent.mockResolvedValue(event);
});

async function render(locale: 'en' | 'tr') {
  return documentOf(await markupOf(KeyDatesSection({ locale })));
}

describe('KeyDatesSection', () => {
  it('shows registration closing, start lists and the race weekend in order', async () => {
    const page = await render('en');
    expect([...page.querySelectorAll('dt')].map((t) => t.textContent)).toEqual([
      'Registration closes',
      'Start lists published',
      'Race weekend',
    ]);
  });

  it('shows the moments in the event zone with the zone named from the message file', async () => {
    const values = [...(await render('en')).querySelectorAll('dd')].map((d) => d.textContent ?? '');
    expect(values[0]).toContain('24 May 2027');
    expect(values[0]).toContain('17:00');
    expect(values[0]).toContain('Türkiye time, UTC+3');
    expect(values[1]).toContain('26 May 2027');
    expect(values[1]).toContain('12:00');
  });

  it('shows the race weekend as a date range', async () => {
    const values = [...(await render('en')).querySelectorAll('dd')].map((d) => d.textContent);
    expect(values[2]).toBe('28–30 May 2027');
  });

  it('keeps the machine-readable moments with their offsets', async () => {
    const times = [...(await render('en')).querySelectorAll('time')];
    expect(times.map((t) => t.getAttribute('datetime'))).toEqual([
      '2027-05-24T17:00:00+03:00',
      '2027-05-26T12:00:00+03:00',
    ]);
  });

  it('speaks Turkish', async () => {
    const page = await render('tr');
    expect(page.querySelector('dt')?.textContent).toBe('Kayıt kapanışı');
    expect(page.body.textContent).toContain('Türkiye saati, UTC+3');
    expect(page.body.textContent).toContain('24 Mayıs 2027');
  });

  it('is a labelled region under the key dates heading', async () => {
    const page = await render('en');
    const heading = page.querySelector('h2');
    expect(heading?.textContent).toBe('Key dates');
    expect(page.querySelector('section')?.getAttribute('aria-labelledby')).toBe(heading?.id);
  });
});
