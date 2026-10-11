import { describe, expect, it } from 'vitest';
import {
  courseFinished,
  courseInProgress,
  courseWithoutSession,
  event,
} from '../fixtures.test-helper';
import { breadcrumbJsonLd, courseJsonLd, eventJsonLd } from './structured-data';

const base = 'https://lagoon.example';
const courses = [courseFinished, courseInProgress, courseWithoutSession];

describe('eventJsonLd', () => {
  const english = eventJsonLd({
    event,
    courses,
    locale: 'en',
    base,
    description: 'An open-water weekend.',
  });

  it('describes the weekend as a sports event on schema.org', () => {
    expect(english).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: 'Test weekend',
      description: 'An open-water weekend.',
    });
  });

  it('gives the page address, the days and the language', () => {
    expect(english).toMatchObject({
      url: `${base}/en`,
      startDate: '2027-05-28',
      endDate: '2027-05-30',
      inLanguage: 'en',
    });
  });

  it('says it is scheduled and takes place in person at the place', () => {
    expect(english).toMatchObject({
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: 'Ölüdeniz',
        address: { '@type': 'PostalAddress', addressLocality: 'Ölüdeniz', addressCountry: 'TR' },
      },
    });
  });

  it('lists each course as a sub-event in the page language, with its own address and start', () => {
    expect(english.subEvent).toHaveLength(3);
    expect(english).toHaveProperty('subEvent[0].@type', 'SportsEvent');
    expect(english).toHaveProperty('subEvent[0].name', '1.5 km swim');
    expect(english).toHaveProperty('subEvent[0].url', `${base}/en/courses/1500m`);
    expect(english).toHaveProperty('subEvent[0].startDate', '2027-05-29T08:30:00+03:00');
  });

  it('leaves the start out of a sub-event that has no session yet', () => {
    expect(english).not.toHaveProperty('subEvent[2].startDate');
    expect(english).toHaveProperty('subEvent[2].name', 'Orphan course');
  });

  it('uses Turkish names and addresses on the Turkish page', () => {
    const turkish = eventJsonLd({ event, courses, locale: 'tr', base, description: 'x' });
    expect(turkish).toMatchObject({ url: `${base}/tr`, inLanguage: 'tr' });
    expect(turkish).toHaveProperty('subEvent[0].name', '1,5 km yüzme');
    expect(turkish).toHaveProperty('subEvent[0].url', `${base}/tr/courses/1500m`);
  });
});

describe('courseJsonLd', () => {
  const english = courseJsonLd({ course: courseFinished, event, locale: 'en', base });

  it('describes the course as a sports event with its name, text and address', () => {
    expect(english).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: '1.5 km swim',
      description: 'A loop along the lagoon.',
      url: `${base}/en/courses/1500m`,
      inLanguage: 'en',
    });
  });

  it('gives the start with its UTC offset and the start place', () => {
    expect(english).toMatchObject({
      startDate: '2027-05-29T08:30:00+03:00',
      location: { '@type': 'Place', name: 'Beach No. 1' },
    });
  });

  it('puts the course under the weekend', () => {
    expect(english.superEvent).toEqual({
      '@type': 'SportsEvent',
      name: 'Test weekend',
      url: `${base}/en`,
    });
  });

  it('uses the start place of a point-to-point course', () => {
    const six = courseJsonLd({ course: courseInProgress, event, locale: 'en', base });
    expect(six).toHaveProperty('location.name', 'Kelebekler Vadisi');
  });

  it('leaves the start out when the course has no session', () => {
    const none = courseJsonLd({ course: courseWithoutSession, event, locale: 'en', base });
    expect(none).not.toHaveProperty('startDate');
  });

  it('is in Turkish on the Turkish page', () => {
    const turkish = courseJsonLd({ course: courseFinished, event, locale: 'tr', base });
    expect(turkish).toMatchObject({
      name: '1,5 km yüzme',
      description: 'Lagün boyunca bir tur.',
      url: `${base}/tr/courses/1500m`,
    });
  });

  it('encodes the course id in the address', () => {
    const odd = courseJsonLd({
      course: { ...courseFinished, id: 'a b/c' },
      event,
      locale: 'en',
      base,
    });
    expect(odd.url).toBe(`${base}/en/courses/a%20b%2Fc`);
  });
});

describe('breadcrumbJsonLd', () => {
  it('lists the trail with positions starting at 1', () => {
    const data = breadcrumbJsonLd([
      { name: 'Home', url: `${base}/en` },
      { name: 'Courses', url: `${base}/en/courses` },
    ]);
    expect(data['@type']).toBe('BreadcrumbList');
    expect(data.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/en` },
      { '@type': 'ListItem', position: 2, name: 'Courses', item: `${base}/en/courses` },
    ]);
  });
});
