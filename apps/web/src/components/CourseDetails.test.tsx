// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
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

import { CourseDetails } from './CourseDetails';

async function render(course = courseFinished, locale: 'en' | 'tr' = 'en') {
  return documentOf(await markupOf(CourseDetails({ course, event, locale })));
}

function facts(page: Document): Record<string, string> {
  return Object.fromEntries(
    [...page.querySelectorAll('dl > div')].map((group) => [
      group.querySelector('dt')?.textContent ?? '',
      group.querySelector('dd')?.textContent ?? '',
    ]),
  );
}

describe('CourseDetails', () => {
  it('shows the description and the course state', async () => {
    const page = await render();
    expect(page.body.textContent).toContain('A loop along the lagoon.');
    expect(page.body.textContent).toContain('Finished');
  });

  it('lists the facts about the course', async () => {
    const list = facts(await render());
    expect(list.Distance).toBe('1.5 km');
    expect(list.Start).toBe('Beach No. 1');
    expect(list.Finish).toBe('Beach No. 1');
    expect(list['Time limit']).toBe('1\u00a0h 15\u00a0min');
    expect(list['Start time']).toContain('08:30');
    expect(list['Start time']).toContain('Türkiye time, UTC+3');
  });

  it('marks the start time up as a time element', async () => {
    const page = await render();
    expect(page.querySelector('time')?.getAttribute('datetime')).toBe('2027-05-29T08:30:00+03:00');
  });

  it('explains the over-the-time-limit status with the limit, as an abbreviation', async () => {
    const page = await render();
    const abbr = page.querySelector('abbr');
    expect(abbr?.textContent).toBe('OTL');
    expect(abbr?.getAttribute('title')).toBe('Over the time limit');
    expect(page.body.textContent).toContain('time limit of 1\u00a0h 15\u00a0min');
  });

  it('hides the status code from assistive technology and reads the Turkish expansion instead', async () => {
    const page = await render(courseFinished, 'tr');
    expect(page.querySelector('abbr')?.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('.sr-only')?.textContent).toBe('Süre sınırı aşıldı');
    expect(page.querySelector('abbr')?.getAttribute('title')).toBe('Süre sınırı aşıldı');
    expect(page.body.textContent).toContain('1\u00a0sa 15\u00a0dk süre sınırını');
  });

  it('has no time limit note for a course without a time limit', async () => {
    const page = await render(courseUpcoming);
    expect(page.querySelector('abbr')).toBeNull();
    expect(facts(page)['Time limit']).toBe('No time limit');
  });

  it('shows an age range when there is a maximum age and "and over" when there is none', async () => {
    expect(facts(await render(courseUpcoming)).Ages).toBe('6 to 12 years');
    expect(facts(await render(courseFinished)).Ages).toBe('16 years and over');
  });

  it('shows a limit of whole hours without minutes', async () => {
    expect(facts(await render(courseInProgress))['Time limit']).toBe('4\u00a0h');
  });

  it('says whether a swim buoy is mandatory', async () => {
    expect(facts(await render(courseInProgress))['Swim buoy']).toBe('Mandatory');
    expect(facts(await render(courseFinished))['Swim buoy']).toBe('Not required');
  });

  it('says whether the course is timed', async () => {
    expect(facts(await render(courseFinished)).Timing).toBe('Timed');
    expect(facts(await render(courseUpcoming)).Timing).toBe('Untimed, finisher list only');
  });

  it('shows the point-to-point course with its own start place', async () => {
    const list = facts(await render(courseInProgress));
    expect(list.Start).toBe('Kelebekler Vadisi');
    expect(list.Finish).toBe('Beach No. 1');
  });

  it('says the start is to be announced and shows no state when the course has no session', async () => {
    const page = await render(courseWithoutSession);
    expect(facts(page)['Start time']).toBe('Start time to be announced');
    expect(page.querySelector('time')).toBeNull();
    expect(page.body.textContent).not.toMatch(/Upcoming|In progress|Finished/);
  });

  it('speaks Turkish', async () => {
    const list = facts(await render(courseFinished, 'tr'));
    expect(list.Mesafe).toBe('1,5 km');
    expect(list['Süre sınırı']).toBe('1\u00a0sa 15\u00a0dk');
  });
});
